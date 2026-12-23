import { createRoot } from "react-dom/client";
import { RouterProvider } from "@tanstack/react-router";
import { getRouter } from "../../src/router";
import "../../src/styles.css";

// The shared TanStack shell owns <html>, <head> and <body>, not a nested div.
createRoot(document).render(<RouterProvider router={getRouter()} />);
