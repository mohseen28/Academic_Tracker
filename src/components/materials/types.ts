export interface HighlightAnnotation {
  id: string;
  type: "highlight";
  page: number;
  position: {
    boundingRect: { x1: number; y1: number; x2: number; y2: number; width: number; height: number; };
    rects: { x1: number; y1: number; x2: number; y2: number; width: number; height: number; }[];
    pageNumber: number;
  };
  content: {
    text: string;
  };
  comment?: string;
  color: string;
  createdAt: string;
}

export interface StickyNoteAnnotation {
  id: string;
  type: "note";
  page: number;
  position: { x: number; y: number; pageNumber: number };
  content: string;
  createdAt: string;
}

export type Annotation = HighlightAnnotation | StickyNoteAnnotation;
