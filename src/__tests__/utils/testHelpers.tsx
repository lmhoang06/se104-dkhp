import * as React from "react"
import { render, type RenderOptions } from "@testing-library/react"

export function createJsonResponse(
  body: unknown,
  init: { ok?: boolean; status?: number } = {}
): Pick<Response, "ok" | "status" | "json"> {
  return {
    ok: init.ok ?? true,
    status: init.status ?? (init.ok === false ? 400 : 200),
    json: async () => body,
  }
}

export function createJsonResponseThatThrows(): Pick<Response, "ok" | "status" | "json"> {
  return {
    ok: false,
    status: 500,
    json: async () => {
      throw new Error("Invalid JSON")
    },
  }
}

export function flushPromises(): Promise<void> {
  return new Promise((resolve) => queueMicrotask(() => resolve()))
}

export function renderWithProviders(ui: React.ReactElement, options?: RenderOptions) {
  // Currently no providers are required for the login page tests.
  return render(ui, options)
}
