import { Globe } from "lucide-react";
import { getFaviconUrl } from "@/lib/bookmarks/favicon";
import { cn } from "@/lib/utils";

type SiteFaviconProps = {
  url: string;
  favicon?: string;
};

export const SiteFavicon = ({ url, favicon }: SiteFaviconProps) => {
  const src = getFaviconUrl(url, favicon);
  if (!src) return <FaviconFallback />;
  return <FaviconImage key={src} src={src} />;
};

const FaviconImage = ({ src }: { src: string }) => {
  // const [status, setStatus] = useState<"loading" | "ready" | "error">(
  // 	"loading",
  // );
  return (
    <span className="relative inline-flex size-4 shrink-0 items-center justify-center">
      {/* {status === "loading" && <FaviconFallback />} */}
      <img
        src={src}
        alt=""
        width={16}
        height={16}
        draggable={false}
        className={cn(
          "size-4 rounded-[3px]",
          // status === "ready" ? "opacity-100" : "absolute opacity-0",
        )}
        // onLoad={() => setStatus("ready")}
      />
    </span>
  );
};

const FaviconFallback = () => (
  <Globe className="size-4 shrink-0 text-foreground/45" aria-hidden />
);
