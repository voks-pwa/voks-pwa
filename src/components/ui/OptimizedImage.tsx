import { type ComponentPropsWithoutRef, memo } from "react";

interface Props extends ComponentPropsWithoutRef<"img"> {
  src: string;
  alt: string;
  lazy?: boolean;
}

export const OptimizedImage = memo(function OptimizedImage({
  src,
  alt,
  className,
  width,
  height,
  lazy = true,
  ...rest
}: Props) {
  return (
    <img
      {...rest}
      src={src}
      alt={alt}
      className={className}
      width={width}
      height={height}
      loading={lazy ? "lazy" : "eager"}
      decoding="async"
    />
  );
});
