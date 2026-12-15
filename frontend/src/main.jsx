import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import RootLayout from "@/appsource/layout";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "@/appsource/globals.css";
createRoot(document.getElementById("root")).render(<StrictMode>
    <BrowserRouter>
      <RootLayout>
          <App />
      </RootLayout>
    </BrowserRouter>
  </StrictMode>);
