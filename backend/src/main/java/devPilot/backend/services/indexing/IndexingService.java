// package devPilot.backend.services;

// import java.time.Instant;
// import java.util.ArrayList;
// import java.util.List;
// import java.util.Map;
// import java.util.UUID;
// import java.util.concurrent.CancellationException;
// import java.util.concurrent.ConcurrentHashMap;
// import java.util.concurrent.ConcurrentMap;

// import org.slf4j.Logger;
// import org.slf4j.LoggerFactory;
// import org.springframework.ai.document.Document;
// import org.springframework.ai.vectorstore.VectorStore;
// import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
// import org.springframework.scheduling.annotation.Async;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;

// import devPilot.backend.entity.IndexStatus;
// import devPilot.backend.entity.Repository;
// import devPilot.backend.entity.User;
// import devPilot.backend.exceptions.NotFoundException;
// import devPilot.backend.exceptions.ConflictException;
// import devPilot.backend.repository.RepositoryRepository;
// import devPilot.backend.services.github.GitHubRateLimiter;
// import devPilot.backend.services.github.GithubApiClient;
// import lombok.RequiredArgsConstructor;

// @Service
// @RequiredArgsConstructor
// public class IndexingService {

//     private static final Logger log = LoggerFactory.getLogger(IndexingService.class);

//     private static final int MAX_FILES = 2_000;
//     private static final int MAX_FILE_SIZE = 1_000_000;
//     private static final int CHUNK_SIZE = 1_200;
//     private static final int CHUNK_OVERLAP = 200;

//     private final RepositoryRepository repositoryRepository;
//     private final UserService userService;
//     private final GithubApiClient githubApiClient;
//     private final GitHubRateLimiter rateLimiter;
//     private final VectorStore vectorStore;
//     private final ConcurrentMap<UUID, IndexingJob> jobs = new ConcurrentHashMap<>();

//     @Transactional
//     public Repository startIndexing(UUID repositoryId, UUID userId) {
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         if (repo.getIndexStatus() == IndexStatus.INDEXING) {
//             return repo;
//         }
//         repo.setIndexStatus(IndexStatus.INDEXING);
//         repo.setFilesTotal(0);
//         repo.setFilesProcessed(0);
//         repo.setChunkCount(0);
//         repo.setIndexedAt(null);
//         repo.setErrorMessage(null);
//         repo.setUpdatedAt(Instant.now());
//         Repository saved = repositoryRepository.save(repo);
//         jobs.put(repositoryId, new IndexingJob());
//         return saved;
//     }

//     @Transactional
//     public Repository cancelIndexing(UUID repositoryId, UUID userId) {
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         if (repo.getIndexStatus() != IndexStatus.INDEXING) {
//             return repo;
//         }

//         IndexingJob job = jobs.get(repositoryId);
//         if (job != null) {
//             job.cancel(vectorStore);
//         }
//         // Keep the persisted enum within the values supported by existing MySQL schemas.
//         repo.setIndexStatus(IndexStatus.FAILED);
//         repo.setErrorMessage("Indexing cancelled by user");
//         repo.setChunkCount(0);
//         repo.setUpdatedAt(Instant.now());
//         return repositoryRepository.save(repo);
//     }

//     @Transactional
//     public Repository deleteIndex(UUID repositoryId, UUID userId) {
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         if (repo.getIndexStatus() == IndexStatus.INDEXING) {
//             throw new ConflictException("Stop indexing before deleting its index");
//         }

//         FilterExpressionBuilder filter = new FilterExpressionBuilder();
//         vectorStore.delete(filter.eq("repositoryId", repositoryId.toString()).build());

//         repo.setIndexStatus(IndexStatus.PENDING);
//         repo.setFilesTotal(0);
//         repo.setFilesProcessed(0);
//         repo.setChunkCount(0);
//         repo.setIndexedAt(null);
//         repo.setErrorMessage(null);
//         repo.setUpdatedAt(Instant.now());
//         return repositoryRepository.save(repo);
//     }

//     @Async("indexingExecutor")
//     public void indexAsync(UUID repositoryId, UUID userId) {
//         IndexingJob job = jobs.computeIfAbsent(repositoryId, ignored -> new IndexingJob());
//         job.runner = Thread.currentThread();
//         try {
//             index(repositoryId, userId, job);
//         } catch (CancellationException e) {
//             markCancelled(repositoryId);
//         } catch (Exception e) {
//             if (job.cancelled) {
//                 markCancelled(repositoryId);
//             } else {
//                 markFailed(repositoryId, e);
//             }
//         } finally {
//             jobs.remove(repositoryId, job);
//             job.runner = null;
//         }
//     }

//     private void index(UUID repositoryId, UUID userId, IndexingJob job) {
//         job.ensureActive();
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         User user = userService.requiredById(userId);
//         String token = userService.decryptAccessToken(user);

//         Map<String, Object> treeResponse = githubApiClient.getRepoTree(
//                 token, repo.getOwner(), repo.getName(), repo.getDefaultBranch());
//         job.ensureActive();
//         Object treeValue = treeResponse == null ? null : treeResponse.get("tree");
//         if (!(treeValue instanceof List<?> tree)) {
//             throw new IllegalStateException("GitHub did not return a repository file tree");
//         }

//         List<Map<?, ?>> files = new ArrayList<>();
//         for (Object item : tree) {
//             if (item instanceof Map<?, ?> file
//                     && "blob".equals(file.get("type"))
//                     && isIndexable(file)) {
//                 files.add(file);
//                 if (files.size() == MAX_FILES) {
//                     break;
//                 }
//             }
//         }
//         updateProgress(repositoryId, files.size(), 0, 0);

//         List<Document> documents = new ArrayList<>();
//         int processed = 0;
//         int chunkCount = 0;
//         for (Map<?, ?> file : files) {
//             job.ensureActive();
//             String path = String.valueOf(file.get("path"));
//             rateLimiter.pause();
//             String content = githubApiClient.getFileContent(token, repo.getOwner(), repo.getName(), path);
//             job.ensureActive();
//             if (content != null && !content.isBlank()) {
//                 chunkCount += addChunks(documents, content, repositoryId, repo.getFullName(), path);
//             }
//             processed++;
//             updateProgress(repositoryId, files.size(), processed, chunkCount);
//             if (documents.size() >= 100) {
//                 job.addToVectorStore(vectorStore, documents);
//                 documents.clear();
//             }
//         }
//         job.ensureActive();
//         if (!documents.isEmpty()) {
//             job.addToVectorStore(vectorStore, documents);
//         }

//         job.ensureActive();
//         Repository current = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         job.ensureActive();
//         current.setFilesTotal(files.size());
//         current.setFilesProcessed(processed);
//         current.setChunkCount(chunkCount);
//         current.setIndexStatus(IndexStatus.READY);
//         current.setIndexedAt(Instant.now());
//         current.setErrorMessage(null);
//         current.setUpdatedAt(Instant.now());
//         repositoryRepository.save(current);
//     }

//     private static boolean isIndexable(Map<?, ?> file) {
//         Object size = file.get("size");
//         if (size instanceof Number number && number.longValue() > MAX_FILE_SIZE) {
//             return false;
//         }
//         Object pathValue = file.get("path");
//         if (pathValue == null) {
//             return false;
//         }
//         String path = String.valueOf(pathValue).toLowerCase();
//         return !path.startsWith(".git/") && !path.startsWith("node_modules/")
//                 && !path.startsWith("vendor/") && !path.startsWith("dist/")
//                 && !path.startsWith("build/") && !path.endsWith(".png")
//                 && !path.endsWith(".jpg") && !path.endsWith(".jpeg")
//                 && !path.endsWith(".gif") && !path.endsWith(".ico")
//                 && !path.endsWith(".pdf") && !path.endsWith(".zip")
//                 && !path.endsWith(".jar") && !path.endsWith(".class")
//                 && !path.endsWith(".lock");
//     }

//     private static int addChunks(List<Document> documents, String content, UUID repositoryId,
//             String fullName, String path) {
//         int start = 0;
//         int chunkIndex = 0;
//         while (start < content.length()) {
//             int end = Math.min(start + CHUNK_SIZE, content.length());
//             String chunk = content.substring(start, end).trim();
//             if (!chunk.isEmpty()) {
//                 documents.add(new Document(chunk, Map.of(
//                         "repositoryId", repositoryId.toString(),
//                         "repository", fullName,
//                         "filePath", path,
//                         "chunkIndex", chunkIndex++)));
//             }
//             if (end == content.length()) {
//                 break;
//             }
//             start = end - CHUNK_OVERLAP;
//         }
//         return chunkIndex;
//     }

//     private void updateProgress(UUID repositoryId, int filesTotal, int filesProcessed, int chunkCount) {
//         repositoryRepository.findById(repositoryId).ifPresent(repo -> {
//             repo.setFilesTotal(filesTotal);
//             repo.setFilesProcessed(filesProcessed);
//             repo.setChunkCount(chunkCount);
//             repo.setUpdatedAt(Instant.now());
//             repositoryRepository.save(repo);
//         });
//     }

//     private void markFailed(UUID repositoryId, Exception error) {
//         repositoryRepository.findById(repositoryId).ifPresent(repo -> {
//             repo.setIndexStatus(IndexStatus.FAILED);
//             repo.setErrorMessage(error.getMessage() == null ? "Indexing failed" : error.getMessage());
//             repo.setUpdatedAt(Instant.now());
//             repositoryRepository.save(repo);
//         });
//     }

//     private void markCancelled(UUID repositoryId) {
//         repositoryRepository.findById(repositoryId).ifPresent(repo -> {
//             // CANCELLED is exposed by RepoService using the cancellation error marker.
//             repo.setIndexStatus(IndexStatus.FAILED);
//             repo.setErrorMessage("Indexing cancelled by user");
//             repo.setUpdatedAt(Instant.now());
//             repositoryRepository.save(repo);
//         });
//     }

//     private static final class IndexingJob {
//         private volatile boolean cancelled;
//         private volatile Thread runner;
//         private final List<String> storedDocumentIds = new ArrayList<>();

//         synchronized void cancel(VectorStore vectorStore) {
//             cancelled = true;
//             if (runner != null) {
//                 runner.interrupt();
//             }
//             if (!storedDocumentIds.isEmpty()) {
//                 try {
//                     // The call is synchronized with addToVectorStore to prevent later writes.
//                     vectorStore.delete(new ArrayList<>(storedDocumentIds));
//                     storedDocumentIds.clear();
//                 } catch (RuntimeException e) {
//                     log.warn("Could not remove partial vector documents for cancelled indexing job", e);
//                 }
//             }
//         }

//         synchronized void addToVectorStore(VectorStore vectorStore, List<Document> documents) {
//             ensureActive();
//             List<Document> batch = new ArrayList<>(documents);
//             vectorStore.add(batch);
//             for (Document document : batch) {
//                 storedDocumentIds.add(document.getId());
//             }
//         }

//         void ensureActive() {
//             if (cancelled || Thread.currentThread().isInterrupted()) {
//                 throw new CancellationException("Indexing cancelled");
//             }
//         }
//     }
// }












// package devPilot.backend.services.indexing;

// import java.time.Instant;
// import java.util.ArrayList;
// import java.util.List;
// import java.util.Map;
// import java.util.UUID;
// import java.util.concurrent.CancellationException;
// import java.util.concurrent.ConcurrentHashMap;
// import java.util.concurrent.ConcurrentMap;

// import org.slf4j.Logger;
// import org.slf4j.LoggerFactory;
// import org.springframework.ai.document.Document;
// import org.springframework.ai.vectorstore.VectorStore;
// import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
// import org.springframework.scheduling.annotation.Async;
// import org.springframework.stereotype.Service;
// import org.springframework.transaction.annotation.Transactional;

// import devPilot.backend.entity.IndexStatus;
// import devPilot.backend.entity.Repository;
// import devPilot.backend.entity.User;
// import devPilot.backend.exceptions.ConflictException;
// import devPilot.backend.exceptions.NotFoundException;
// import devPilot.backend.repository.RepositoryRepository;
// import devPilot.backend.services.UserService;
// import devPilot.backend.services.github.GitHubRateLimiter;
// import devPilot.backend.services.github.GithubApiClient;
// import lombok.RequiredArgsConstructor;

// @Service
// @RequiredArgsConstructor
// public class IndexingService {

//     private static final Logger log = LoggerFactory.getLogger(IndexingService.class);

//     private static final int MAX_FILES = 2_000;
//     private static final int MAX_FILE_SIZE = 1_000_000;
//     private static final int CHUNK_SIZE = 1_200;
//     private static final int CHUNK_OVERLAP = 200;
//     private static final int EMBEDDING_BATCH_SIZE = 25;
//     private static final long EMBEDDING_BATCH_DELAY_MS = 16_000L;

//     private final RepositoryRepository repositoryRepository;
//     private final UserService userService;
//     private final GithubApiClient githubApiClient;
//     private final GitHubRateLimiter rateLimiter;
//     private final VectorStore vectorStore;
//     private final ConcurrentMap<UUID, IndexingJob> jobs = new ConcurrentHashMap<>();

//     @Transactional
//     public Repository startIndexing(UUID repositoryId, UUID userId) {
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         if (repo.getIndexStatus() == IndexStatus.INDEXING) {
//             return repo;
//         }
//         repo.setIndexStatus(IndexStatus.INDEXING);
//         repo.setFilesTotal(0);
//         repo.setFilesProcessed(0);
//         repo.setChunkCount(0);
//         repo.setIndexedAt(null);
//         repo.setErrorMessage(null);
//         repo.setUpdatedAt(Instant.now());
//         Repository saved = repositoryRepository.save(repo);
//         jobs.put(repositoryId, new IndexingJob());
//         return saved;
//     }

//     @Transactional
//     public Repository cancelIndexing(UUID repositoryId, UUID userId) {
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         if (repo.getIndexStatus() != IndexStatus.INDEXING) {
//             return repo;
//         }

//         IndexingJob job = jobs.get(repositoryId);
//         if (job != null) {
//             job.cancel(vectorStore);
//         }
//         // Keep the persisted enum within the values supported by existing MySQL schemas.
//         repo.setIndexStatus(IndexStatus.FAILED);
//         repo.setErrorMessage("Indexing cancelled by user");
//         repo.setChunkCount(0);
//         repo.setUpdatedAt(Instant.now());
//         return repositoryRepository.save(repo);
//     }

//     @Transactional
//     public Repository deleteIndex(UUID repositoryId, UUID userId) {
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         if (repo.getIndexStatus() == IndexStatus.INDEXING) {
//             throw new ConflictException("Stop indexing before deleting its index");
//         }

//         FilterExpressionBuilder filter = new FilterExpressionBuilder();
//         vectorStore.delete(filter.eq("repositoryId", repositoryId.toString()).build());

//         repo.setIndexStatus(IndexStatus.PENDING);
//         repo.setFilesTotal(0);
//         repo.setFilesProcessed(0);
//         repo.setChunkCount(0);
//         repo.setIndexedAt(null);
//         repo.setErrorMessage(null);
//         repo.setUpdatedAt(Instant.now());
//         return repositoryRepository.save(repo);
//     }

//     @Async("indexingExecutor")
//     public void indexAsync(UUID repositoryId, UUID userId) {
//         IndexingJob job = jobs.computeIfAbsent(repositoryId, ignored -> new IndexingJob());
//         job.runner = Thread.currentThread();
//         try {
//             index(repositoryId, userId, job);
//         } catch (CancellationException e) {
//             markCancelled(repositoryId);
//         } catch (Exception e) {
//             if (job.cancelled) {
//                 markCancelled(repositoryId);
//             } else {
//                 markFailed(repositoryId, e);
//             }
//         } finally {
//             jobs.remove(repositoryId, job);
//             job.runner = null;
//         }
//     }

//     private void index(UUID repositoryId, UUID userId, IndexingJob job) {
//         job.ensureActive();
//         Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         User user = userService.requiredById(userId);
//         String token = userService.decryptAccessToken(user);

//         Map<String, Object> treeResponse = githubApiClient.getRepoTree(
//                 token, repo.getOwner(), repo.getName(), repo.getDefaultBranch());
//         job.ensureActive();
//         Object treeValue = treeResponse == null ? null : treeResponse.get("tree");
//         if (!(treeValue instanceof List<?> tree)) {
//             throw new IllegalStateException("GitHub did not return a repository file tree");
//         }

//         List<Map<?, ?>> files = new ArrayList<>();
//         for (Object item : tree) {
//             if (item instanceof Map<?, ?> file
//                     && "blob".equals(file.get("type"))
//                     && isIndexable(file)) {
//                 files.add(file);
//                 if (files.size() == MAX_FILES) {
//                     break;
//                 }
//             }
//         }
//         updateProgress(repositoryId, files.size(), 0, 0);

//         List<Document> documents = new ArrayList<>();
//         int processed = 0;
//         int chunkCount = 0;
//         for (Map<?, ?> file : files) {
//             job.ensureActive();
//             String path = String.valueOf(file.get("path"));
//             rateLimiter.pause();
//             String content = githubApiClient.getFileContent(token, repo.getOwner(), repo.getName(), path);
//             job.ensureActive();
//             if (content != null && !content.isBlank()) {
//                 chunkCount += addChunks(documents, content, repositoryId, repo.getFullName(), path);
//             }
//             processed++;
//             updateProgress(repositoryId, files.size(), processed, chunkCount);

//             while (documents.size() >= EMBEDDING_BATCH_SIZE) {
//                 List<Document> batch = new ArrayList<>(documents.subList(0, EMBEDDING_BATCH_SIZE));
//                 documents.subList(0, EMBEDDING_BATCH_SIZE).clear();
//                 job.addToVectorStore(vectorStore, batch);
//                 sleepBetweenBatches(job);
//             }
//         }
//         job.ensureActive();
//         if (!documents.isEmpty()) {
//             job.addToVectorStore(vectorStore, documents);
//             documents.clear();
//         }

//         job.ensureActive();
//         Repository current = repositoryRepository.findByIdAndUserId(repositoryId, userId)
//                 .orElseThrow(() -> new NotFoundException("Repository not found"));
//         job.ensureActive();
//         current.setFilesTotal(files.size());
//         current.setFilesProcessed(processed);
//         current.setChunkCount(chunkCount);
//         current.setIndexStatus(IndexStatus.READY);
//         current.setIndexedAt(Instant.now());
//         current.setErrorMessage(null);
//         current.setUpdatedAt(Instant.now());
//         repositoryRepository.save(current);
//     }

//     private static void sleepBetweenBatches(IndexingJob job) {
//         try {
//             Thread.sleep(EMBEDDING_BATCH_DELAY_MS);
//         } catch (InterruptedException e) {
//             Thread.currentThread().interrupt();
//             throw new CancellationException("Indexing cancelled");
//         }
//         job.ensureActive();
//     }
//     private static boolean isIndexable(Map<?, ?> file) {
//         Object size = file.get("size");
//         if (size instanceof Number number && number.longValue() > MAX_FILE_SIZE) {
//             return false;
//         }
//         Object pathValue = file.get("path");
//         if (pathValue == null) {
//             return false;
//         }
//         String path = String.valueOf(pathValue).toLowerCase();
//         return !path.startsWith(".git/") && !path.startsWith("node_modules/")
//                 && !path.startsWith("vendor/") && !path.startsWith("dist/")
//                 && !path.startsWith("build/") && !path.endsWith(".png")
//                 && !path.endsWith(".jpg") && !path.endsWith(".jpeg")
//                 && !path.endsWith(".gif") && !path.endsWith(".ico")
//                 && !path.endsWith(".pdf") && !path.endsWith(".zip")
//                 && !path.endsWith(".jar") && !path.endsWith(".class")
//                 && !path.endsWith(".lock");
//     }

//     private static int addChunks(List<Document> documents, String content, UUID repositoryId,
//             String fullName, String path) {
//         int start = 0;
//         int chunkIndex = 0;
//         while (start < content.length()) {
//             int end = Math.min(start + CHUNK_SIZE, content.length());
//             String chunk = content.substring(start, end).trim();
//             if (!chunk.isEmpty()) {
//                 documents.add(new Document(chunk, Map.of(
//                         "repositoryId", repositoryId.toString(),
//                         "repository", fullName,
//                         "filePath", path,
//                         "chunkIndex", chunkIndex++)));
//             }
//             if (end == content.length()) {
//                 break;
//             }
//             start = end - CHUNK_OVERLAP;
//         }
//         return chunkIndex;
//     }

//     private void updateProgress(UUID repositoryId, int filesTotal, int filesProcessed, int chunkCount) {
//         repositoryRepository.findById(repositoryId).ifPresent(repo -> {
//             repo.setFilesTotal(filesTotal);
//             repo.setFilesProcessed(filesProcessed);
//             repo.setChunkCount(chunkCount);
//             repo.setUpdatedAt(Instant.now());
//             repositoryRepository.save(repo);
//         });
//     }

//     private void markFailed(UUID repositoryId, Exception error) {
//         repositoryRepository.findById(repositoryId).ifPresent(repo -> {
//             repo.setIndexStatus(IndexStatus.FAILED);
//             repo.setErrorMessage(error.getMessage() == null ? "Indexing failed" : error.getMessage());
//             repo.setUpdatedAt(Instant.now());
//             repositoryRepository.save(repo);
//         });
//     }

//     private void markCancelled(UUID repositoryId) {
//         repositoryRepository.findById(repositoryId).ifPresent(repo -> {
//             // CANCELLED is exposed by RepoService using the cancellation error marker.
//             repo.setIndexStatus(IndexStatus.FAILED);
//             repo.setErrorMessage("Indexing cancelled by user");
//             repo.setUpdatedAt(Instant.now());
//             repositoryRepository.save(repo);
//         });
//     }

//     private static final class IndexingJob {
//         private volatile boolean cancelled;
//         private volatile Thread runner;
//         private final List<String> storedDocumentIds = new ArrayList<>();

//         synchronized void cancel(VectorStore vectorStore) {
//             cancelled = true;
//             if (runner != null) {
//                 runner.interrupt();
//             }
//             if (!storedDocumentIds.isEmpty()) {
//                 try {
//                     // The call is synchronized with addToVectorStore to prevent later writes.
//                     vectorStore.delete(new ArrayList<>(storedDocumentIds));
//                     storedDocumentIds.clear();
//                 } catch (RuntimeException e) {
//                     log.warn("Could not remove partial vector documents for cancelled indexing job", e);
//                 }
//             }
//         }

//         synchronized void addToVectorStore(VectorStore vectorStore, List<Document> documents) {
//             ensureActive();
//             List<Document> batch = new ArrayList<>(documents);
//             vectorStore.add(batch);
//             for (Document document : batch) {
//                 storedDocumentIds.add(document.getId());
//             }
//         }

//         void ensureActive() {
//             if (cancelled || Thread.currentThread().isInterrupted()) {
//                 throw new CancellationException("Indexing cancelled");
//             }
//         }
//     }
// }

package devPilot.backend.services.indexing;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CancellationException;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import devPilot.backend.entity.IndexStatus;
import devPilot.backend.entity.Repository;
import devPilot.backend.entity.User;
import devPilot.backend.exceptions.ConflictException;
import devPilot.backend.exceptions.NotFoundException;
import devPilot.backend.repository.RepositoryRepository;
import devPilot.backend.services.UserService;
import devPilot.backend.services.ai.RagSettings;
import devPilot.backend.services.github.GitHubRateLimiter;
import devPilot.backend.services.github.GithubApiClient;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class IndexingService {

    private static final Logger log = LoggerFactory.getLogger(IndexingService.class);

    private static final int MAX_FILES = 2_000;
    private static final int MAX_FILE_SIZE = 1_000_000;
    private static final int CHUNK_SIZE = 1_200;
    private static final int CHUNK_OVERLAP = 200;
    private static final int EMBEDDING_BATCH_SIZE = 15;
    private static final long EMBEDDING_BATCH_DELAY_MS = 15_000L;

    private final RepositoryRepository repositoryRepository;
    private final UserService userService;
    private final GithubApiClient githubApiClient;
    private final GitHubRateLimiter rateLimiter;
    private final VectorStore vectorStore;
    private final ConcurrentMap<UUID, IndexingJob> jobs = new ConcurrentHashMap<>();

    @Transactional
    public Repository startIndexing(UUID repositoryId, UUID userId) {
        Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
        if (repo.getIndexStatus() == IndexStatus.INDEXING) {
            return repo;
        }
        repo.setIndexStatus(IndexStatus.INDEXING);
        repo.setFilesTotal(0);
        repo.setFilesProcessed(0);
        repo.setChunkCount(0);
        repo.setIndexedAt(null);
        repo.setErrorMessage(null);
        repo.setUpdatedAt(Instant.now());
        Repository saved = repositoryRepository.save(repo);
        jobs.put(repositoryId, new IndexingJob());
        return saved;
    }

    @Transactional
    public Repository cancelIndexing(UUID repositoryId, UUID userId) {
        Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
        if (repo.getIndexStatus() != IndexStatus.INDEXING) {
            return repo;
        }

        IndexingJob job = jobs.get(repositoryId);
        if (job != null) {
            job.cancel(vectorStore);
        }
        // Keep the persisted enum within the values supported by existing MySQL schemas.
        repo.setIndexStatus(IndexStatus.FAILED);
        repo.setErrorMessage("Indexing cancelled by user");
        repo.setChunkCount(0);
        repo.setUpdatedAt(Instant.now());
        return repositoryRepository.save(repo);
    }

    @Transactional
    public Repository deleteIndex(UUID repositoryId, UUID userId) {
        Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
        if (repo.getIndexStatus() == IndexStatus.INDEXING) {
            throw new ConflictException("Stop indexing before deleting its index");
        }

        FilterExpressionBuilder filter = new FilterExpressionBuilder();
        vectorStore.delete(filter.eq(RagSettings.METADATA_REPO_ID, repositoryId.toString()).build());

        repo.setIndexStatus(IndexStatus.PENDING);
        repo.setFilesTotal(0);
        repo.setFilesProcessed(0);
        repo.setChunkCount(0);
        repo.setIndexedAt(null);
        repo.setErrorMessage(null);
        repo.setUpdatedAt(Instant.now());
        return repositoryRepository.save(repo);
    }

    @Async("indexingExecutor")
    public void indexAsync(UUID repositoryId, UUID userId) {
        IndexingJob job = jobs.computeIfAbsent(repositoryId, ignored -> new IndexingJob());
        job.runner = Thread.currentThread();
        try {
            index(repositoryId, userId, job);
        } catch (CancellationException e) {
            markCancelled(repositoryId);
        } catch (Exception e) {
            if (job.cancelled) {
                markCancelled(repositoryId);
            } else {
                markFailed(repositoryId, e);
            }
        } finally {
            jobs.remove(repositoryId, job);
            job.runner = null;
        }
    }

    private void index(UUID repositoryId, UUID userId, IndexingJob job) {
        job.ensureActive();
        Repository repo = repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
        User user = userService.requiredById(userId);
        String token = userService.decryptAccessToken(user);

        Map<String, Object> treeResponse = githubApiClient.getRepoTree(
                token, repo.getOwner(), repo.getName(), repo.getDefaultBranch());
        job.ensureActive();
        Object treeValue = treeResponse == null ? null : treeResponse.get("tree");
        if (!(treeValue instanceof List<?> tree)) {
            throw new IllegalStateException("GitHub did not return a repository file tree");
        }

        List<Map<?, ?>> files = new ArrayList<>();
        for (Object item : tree) {
            if (item instanceof Map<?, ?> file
                    && "blob".equals(file.get("type"))
                    && isIndexable(file)) {
                files.add(file);
                if (files.size() == MAX_FILES) {
                    break;
                }
            }
        }
        updateProgress(repositoryId, files.size(), 0, 0);

        List<Document> documents = new ArrayList<>();
        int processed = 0;
        int chunkCount = 0;
        for (Map<?, ?> file : files) {
            job.ensureActive();
            String path = String.valueOf(file.get("path"));
            rateLimiter.pause();
            String content = githubApiClient.getFileContent(token, repo.getOwner(), repo.getName(), path);
            job.ensureActive();
            if (content != null && !content.isBlank()) {
                chunkCount += addChunks(documents, content, repositoryId, repo.getFullName(), path);
            }
            processed++;
            updateProgress(repositoryId, files.size(), processed, chunkCount);

            while (documents.size() >= EMBEDDING_BATCH_SIZE) {
                List<Document> batch = new ArrayList<>(documents.subList(0, EMBEDDING_BATCH_SIZE));
                documents.subList(0, EMBEDDING_BATCH_SIZE).clear();
                job.addToVectorStore(vectorStore, batch);
                sleepBetweenBatches(job);
            }
        }
        job.ensureActive();
        if (!documents.isEmpty()) {
            job.addToVectorStore(vectorStore, documents);
            documents.clear();
        }

        job.ensureActive();
        Repository current = repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
        job.ensureActive();
        current.setFilesTotal(files.size());
        current.setFilesProcessed(processed);
        current.setChunkCount(chunkCount);
        current.setIndexStatus(IndexStatus.READY);
        current.setIndexedAt(Instant.now());
        current.setErrorMessage(null);
        current.setUpdatedAt(Instant.now());
        repositoryRepository.save(current);
    }

    private static void sleepBetweenBatches(IndexingJob job) {
        try {
            Thread.sleep(EMBEDDING_BATCH_DELAY_MS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new CancellationException("Indexing cancelled");
        }
        job.ensureActive();
    }
    private static boolean isIndexable(Map<?, ?> file) {
        Object size = file.get("size");
        if (size instanceof Number number && number.longValue() > MAX_FILE_SIZE) {
            return false;
        }
        Object pathValue = file.get("path");
        if (pathValue == null) {
            return false;
        }
        String path = String.valueOf(pathValue).toLowerCase();
        return !path.startsWith(".git/") && !path.startsWith("node_modules/")
                && !path.startsWith("vendor/") && !path.startsWith("dist/")
                && !path.startsWith("build/") && !path.endsWith(".png")
                && !path.endsWith(".jpg") && !path.endsWith(".jpeg")
                && !path.endsWith(".gif") && !path.endsWith(".ico")
                && !path.endsWith(".pdf") && !path.endsWith(".zip")
                && !path.endsWith(".jar") && !path.endsWith(".class")
                && !path.endsWith(".lock");
    }

    private static int addChunks(List<Document> documents, String content, UUID repositoryId,
            String fullName, String path) {
        int start = 0;
        int chunkIndex = 0;
        while (start < content.length()) {
            int end = Math.min(start + CHUNK_SIZE, content.length());
            String chunk = content.substring(start, end).trim();
            if (!chunk.isEmpty()) {
                documents.add(new Document(chunk, Map.of(
                        RagSettings.METADATA_REPO_ID, repositoryId.toString(),
                        "repository", fullName,
                        "filePath", path,
                        "chunkIndex", chunkIndex++)));
            }
            if (end == content.length()) {
                break;
            }
            start = end - CHUNK_OVERLAP;
        }
        return chunkIndex;
    }

    private void updateProgress(UUID repositoryId, int filesTotal, int filesProcessed, int chunkCount) {
        repositoryRepository.findById(repositoryId).ifPresent(repo -> {
            repo.setFilesTotal(filesTotal);
            repo.setFilesProcessed(filesProcessed);
            repo.setChunkCount(chunkCount);
            repo.setUpdatedAt(Instant.now());
            repositoryRepository.save(repo);
        });
    }

    private void markFailed(UUID repositoryId, Exception error) {
        repositoryRepository.findById(repositoryId).ifPresent(repo -> {
            repo.setIndexStatus(IndexStatus.FAILED);
            repo.setErrorMessage(error.getMessage() == null ? "Indexing failed" : error.getMessage());
            repo.setUpdatedAt(Instant.now());
            repositoryRepository.save(repo);
        });
    }

    private void markCancelled(UUID repositoryId) {
        repositoryRepository.findById(repositoryId).ifPresent(repo -> {
            // CANCELLED is exposed by RepoService using the cancellation error marker.
            repo.setIndexStatus(IndexStatus.FAILED);
            repo.setErrorMessage("Indexing cancelled by user");
            repo.setUpdatedAt(Instant.now());
            repositoryRepository.save(repo);
        });
    }

    private static final class IndexingJob {
        private volatile boolean cancelled;
        private volatile Thread runner;
        private final List<String> storedDocumentIds = new ArrayList<>();

        synchronized void cancel(VectorStore vectorStore) {
            cancelled = true;
            if (runner != null) {
                runner.interrupt();
            }
            if (!storedDocumentIds.isEmpty()) {
                try {
                    // The call is synchronized with addToVectorStore to prevent later writes.
                    vectorStore.delete(new ArrayList<>(storedDocumentIds));
                    storedDocumentIds.clear();
                } catch (RuntimeException e) {
                    log.warn("Could not remove partial vector documents for cancelled indexing job", e);
                }
            }
        }

        synchronized void addToVectorStore(VectorStore vectorStore, List<Document> documents) {
            ensureActive();
            List<Document> batch = new ArrayList<>(documents);
            int maxRetries = 3;
            for (int attempt = 1; attempt <= maxRetries; attempt++) {
                try {
                    vectorStore.add(batch);
                    for (Document document : batch) {
                        storedDocumentIds.add(document.getId());
                    }
                    return;
                } catch (RuntimeException e) {
                    boolean isRateLimit = e.getMessage() != null
                            && (e.getMessage().contains("429") || e.getMessage().contains("RESOURCE_EXHAUSTED"));
                    if (!isRateLimit || attempt == maxRetries) {
                        throw e;
                    }
                    log.warn("Gemini embedding 429 rate limit hit (attempt {}/{}). Waiting 60s before retry...",
                            attempt, maxRetries);
                    try {
                        Thread.sleep(60_000L);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new CancellationException("Indexing cancelled");
                    }
                    ensureActive();
                }
            }
        }


        void ensureActive() {
            if (cancelled || Thread.currentThread().isInterrupted()) {
                throw new CancellationException("Indexing cancelled");
            }
        }
    }
}
