
export enum AppState {
  INITIALIZING = 'INITIALIZING',
  LIVE = 'LIVE',
  REPLAYING = 'REPLAYING',
  ERROR = 'ERROR'
}

export interface VideoChunk {
  blob: Blob;
  timestamp: number;
}
