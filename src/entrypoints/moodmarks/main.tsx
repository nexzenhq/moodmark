import App from "./App.tsx";
import { startPageSync } from "@/stores/page";
import { mountApp } from "@/lib/mount-app";
import "@/styles/globals.css";

startPageSync();
mountApp(App);
