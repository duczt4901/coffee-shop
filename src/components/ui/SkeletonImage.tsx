"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { revealLoadedImage } from "@/lib/image-load-reveal";
import imagePlaceholders from "@/data/image-placeholders.json";
import responsiveImages from "@/data/responsive-images.json";
import { pageImageAlt } from "@/data/page-images";

export function SkeletonImage({ alt, className, onLoad, onError, placeholder, blurDataURL, revealOnLoad = true, ...props }: ImageProps & { revealOnLoad?: boolean }) {
    const [settled, setSettled] = useState<{ src: ImageProps["src"]; failed: boolean } | null>(null);
    const finished = settled?.src === props.src;
    const src = typeof props.src === "string" ? props.src : undefined;
    const preview = blurDataURL ?? (src ? (imagePlaceholders as Record<string, string>)[src] : undefined);

    const image = (
        <Image
            data-image-reveal-skip={src?.startsWith("/images/products/") || undefined}
            {...props}
            alt={src && alt ? pageImageAlt[src] || alt : alt}
            placeholder={placeholder ?? (preview ? "blur" : "empty")}
            blurDataURL={preview}
            className={cn(className, !finished && !preview && "motion-safe:animate-pulse", (!finished || settled?.failed) && "bg-foreground/10")}
            onLoad={(event) => {
                setSettled({ src: props.src, failed: false });
                if (revealOnLoad) revealLoadedImage(event.currentTarget);
                onLoad?.(event);
            }}
            onError={(event) => {
                setSettled({ src: props.src, failed: true });
                onError?.(event);
            }}
        />
    );
    const srcSet = src ? (responsiveImages as Record<string, string>)[src] : undefined;
    return srcSet ? <picture style={props.fill ? { position: "absolute", inset: 0 } : { display: "contents" }}>
        <source style={{ display: "none" }} srcSet={srcSet} sizes={props.sizes ?? "(min-width: 768px) 25vw, 66vw"} />
        {image}
    </picture> : image;
}
