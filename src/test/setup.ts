import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// jsdom'da bulunmayan tarayıcı parçaları.
HTMLCanvasElement.prototype.getContext = () => null;
window.scrollTo = () => {};
Element.prototype.scrollTo = () => {};
Element.prototype.scrollIntoView = () => {};
window.matchMedia = vi.fn((query: string) => ({ matches: true, media: query, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);

afterEach(cleanup);
