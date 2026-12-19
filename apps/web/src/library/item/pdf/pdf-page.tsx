import { useEffect, useState } from "react";
import { Page } from "react-pdf";

const NEAR = "800px";
const LETTER = 11 / 8.5;

const useNear = (target: HTMLElement | null) => {
  const [near, setNear] = useState(() => !("IntersectionObserver" in window));

  useEffect(() => {
    if (target === null || near) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some(({ isIntersecting }) => isIntersecting)) {
          setNear(true);
        }
      },
      { root: target.closest("[data-pdf-pages]"), rootMargin: NEAR },
    );

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [near, target]);

  return near;
};

export const PdfPage = ({ index, width }: { index: number; width: number }) => {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [ratio, setRatio] = useState(LETTER);
  const near = useNear(frame);

  return (
    <div
      ref={setFrame}
      data-page={index + 1}
      className="relative mx-auto shrink-0 bg-white shadow-sm"
      style={{ height: width * ratio, width }}
    >
      {near ? (
        <Page
          pageNumber={index + 1}
          width={width}
          loading={null}
          suspense={false}
          className="[&_.textLayer]:select-text"
          onLoadSuccess={(page) => {
            const viewport = page.getViewport({ scale: 1 });
            setRatio(viewport.height / viewport.width);
          }}
        />
      ) : null}
    </div>
  );
};
