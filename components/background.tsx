import { CustomBackground } from "./custom-background";

// Фон сайта. Готовые варианты нарисованы на CSS (globals.css) и включаются
// атрибутом data-bg у тега <html>; свой файл показывает CustomBackground.
// aria-hidden: программы чтения с экрана это украшение пропускают.
export function Background() {
  return (
    <>
      <div className="bg-scene tone" aria-hidden="true">
        <div className="scene scene-grid" />
        <div className="scene scene-blobs">
          <span className="blob blob-1" />
          <span className="blob blob-2" />
          <span className="blob blob-3" />
        </div>
        <div className="scene scene-aurora" />
      </div>
      <CustomBackground />
    </>
  );
}
