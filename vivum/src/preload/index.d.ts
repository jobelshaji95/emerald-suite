import type { VivumApi } from './index'

declare global {
  interface Window {
    vivum: VivumApi
  }
}

export {}
