import { useLocation, useNavigate } from "react-router-dom";
import { useMemo } from "react";
export function useRouter() {
    const navigate = useNavigate();
    return useMemo(() => ({
        push: (to) => navigate(to),
        replace: (to) => navigate(to, { replace: true }),
    }), [navigate]);
}
export function usePathname() {
    return useLocation().pathname;
}
export function useSearchParams() {
    return new URLSearchParams(useLocation().search);
}
