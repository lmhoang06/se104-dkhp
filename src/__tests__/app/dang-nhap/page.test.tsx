// @vitest-environment jsdom
import * as React from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { act, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"

import { createJsonResponse, createJsonResponseThatThrows, renderWithProviders } from "@/__tests__/utils/testHelpers"

let mockPush: ReturnType<typeof vi.fn>
let mockSearchParams: URLSearchParams

vi.mock("next/navigation", () => {
  return {
    useRouter: () => ({ push: mockPush }),
    useSearchParams: () => mockSearchParams,
  }
})

vi.mock("sonner", () => {
  return {
    toast: {
      success: vi.fn(),
      error: vi.fn(),
    },
  }
})

import { toast } from "sonner"

import DangNhapPage from "@/app/dang-nhap/page"

type FetchMock = ReturnType<typeof vi.fn>

function setSearchParams(value: string) {
  mockSearchParams = new URLSearchParams(value)
}

function getUsernameInput() {
  return screen.getByLabelText("Tên đăng nhập") as HTMLInputElement
}

function getPasswordInput() {
  return screen.getByLabelText("Mật khẩu") as HTMLInputElement
}

function getSubmitButton() {
  return screen.getByRole("button", { name: "Đăng nhập" }) as HTMLButtonElement
}

async function fillForm(username: string, password: string) {
  const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })
  await user.type(getUsernameInput(), username)
  await user.type(getPasswordInput(), password)
  return user
}

describe("/dang-nhap page", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  beforeEach(() => {
    mockPush = vi.fn()
    mockSearchParams = new URLSearchParams()

    vi.unstubAllEnvs()

    ;(globalThis.fetch as unknown as FetchMock) = vi.fn()
    vi.mocked(toast.success).mockClear()
    vi.mocked(toast.error).mockClear()
  })

  it("shows validation errors when fields are empty", async () => {
    renderWithProviders(<DangNhapPage />)

    const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })
    await user.click(getSubmitButton())

    expect(await screen.findByText("Vui lòng nhập tên đăng nhập")).toBeInTheDocument()
    expect(await screen.findByText("Vui lòng nhập mật khẩu")).toBeInTheDocument()
    expect(globalThis.fetch).not.toHaveBeenCalled()

    expect(getUsernameInput()).toHaveAttribute("aria-invalid", "true")
    expect(getPasswordInput()).toHaveAttribute("aria-invalid", "true")
  })

  it("shows validation error when username is whitespace", async () => {
    renderWithProviders(<DangNhapPage />)

    const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })
    await user.type(getUsernameInput(), "   ")
    await user.type(getPasswordInput(), "pw")
    await user.click(getSubmitButton())

    expect(await screen.findByText("Vui lòng nhập tên đăng nhập")).toBeInTheDocument()
    expect(globalThis.fetch).not.toHaveBeenCalled()
  })

  it("clears field errors when user types", async () => {
    renderWithProviders(<DangNhapPage />)

    const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })
    await user.click(getSubmitButton())

    expect(await screen.findByText("Vui lòng nhập tên đăng nhập")).toBeInTheDocument()

    await user.type(getUsernameInput(), "user1")

    await waitFor(() => {
      expect(screen.queryByText("Vui lòng nhập tên đăng nhập")).not.toBeInTheDocument()
    })
  })

  it("submits to API with correct payload and shows loading state", async () => {
    ;(globalThis.fetch as unknown as FetchMock).mockImplementation(() =>
      new Promise((resolve) => setTimeout(() => resolve(createJsonResponse({ message: "Đăng nhập thành công" })), 10))
    )

    renderWithProviders(<DangNhapPage />)

    const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })
    await user.type(getUsernameInput(), "user1")
    await user.type(getPasswordInput(), "pw1")
    await user.click(getSubmitButton())

    expect(screen.getByRole("button", { name: "Đang đăng nhập..." })).toBeDisabled()

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    })

    const [url, init] = (globalThis.fetch as unknown as FetchMock).mock.calls[0]
    expect(url).toBe("/api/dang-nhap")
    expect(init).toMatchObject({
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    })

    const parsedBody = JSON.parse((init as RequestInit).body as string)
    expect(parsedBody).toEqual({ tenDangNhap: "user1", matKhau: "pw1" })
  })

  it("on success: shows toast then redirects to /trang-chu after default delay", async () => {
    ;(globalThis.fetch as unknown as FetchMock).mockResolvedValue(
      createJsonResponse({ message: "Đăng nhập thành công" }, { ok: true, status: 200 })
    )

    renderWithProviders(<DangNhapPage />)

    const setTimeoutSpy = vi.spyOn(window, "setTimeout")

    const user = await fillForm("user1", "pw1")
    await user.click(getSubmitButton())

    await waitFor(() => {
      expect(vi.mocked(toast.success)).toHaveBeenCalledWith("Đăng nhập thành công")
    })

    const redirectTimeoutCall = setTimeoutSpy.mock.calls.find(([, delay]) => delay === 2000)
    expect(redirectTimeoutCall).toBeTruthy()

    // Execute the scheduled redirect callback immediately.
    ;(redirectTimeoutCall![0] as unknown as () => void)()
    expect(mockPush).toHaveBeenCalledWith("/trang-chu")

    setTimeoutSpy.mockRestore()
  })

  it("on success: redirects to redirect query param when provided", async () => {
    setSearchParams("redirect=/thong-tin")

    ;(globalThis.fetch as unknown as FetchMock).mockResolvedValue(
      createJsonResponse({ message: "Đăng nhập thành công" }, { ok: true, status: 200 })
    )

    renderWithProviders(<DangNhapPage />)

    const setTimeoutSpy = vi.spyOn(window, "setTimeout")

    expect(
      screen.getByText(/Sau khi đăng nhập, bạn sẽ được chuyển tới/i)
    ).toBeInTheDocument()

    const user = await fillForm("user1", "pw1")
    await user.click(getSubmitButton())

    await waitFor(() => {
      expect(vi.mocked(toast.success)).toHaveBeenCalled()
    })

    const redirectTimeoutCall = setTimeoutSpy.mock.calls.find(([, delay]) => delay === 2000)
    expect(redirectTimeoutCall).toBeTruthy()
    ;(redirectTimeoutCall![0] as unknown as () => void)()
    expect(mockPush).toHaveBeenCalledWith("/thong-tin")

    setTimeoutSpy.mockRestore()
  })

  it("sanitizes invalid redirect paths (protocol-relative) and falls back to /trang-chu", async () => {
    setSearchParams("redirect=//evil.com")

    ;(globalThis.fetch as unknown as FetchMock).mockResolvedValue(
      createJsonResponse({ message: "Đăng nhập thành công" }, { ok: true, status: 200 })
    )

    renderWithProviders(<DangNhapPage />)

    const setTimeoutSpy = vi.spyOn(window, "setTimeout")

    expect(
      screen.queryByText(/Sau khi đăng nhập, bạn sẽ được chuyển tới/i)
    ).not.toBeInTheDocument()

    const user = await fillForm("user1", "pw1")
    await user.click(getSubmitButton())

    await waitFor(() => {
      expect(vi.mocked(toast.success)).toHaveBeenCalled()
    })

    const redirectTimeoutCall = setTimeoutSpy.mock.calls.find(([, delay]) => delay === 2000)
    expect(redirectTimeoutCall).toBeTruthy()
    ;(redirectTimeoutCall![0] as unknown as () => void)()
    expect(mockPush).toHaveBeenCalledWith("/trang-chu")

    setTimeoutSpy.mockRestore()
  })

  it("shows API error message and error toast when login fails", async () => {
    ;(globalThis.fetch as unknown as FetchMock).mockResolvedValue(
      createJsonResponse({ message: "Sai tài khoản hoặc mật khẩu", code: "INVALID_CREDENTIALS" }, { ok: false, status: 401 })
    )

    renderWithProviders(<DangNhapPage />)

    const user = await fillForm("user1", "wrong")
    await user.click(getSubmitButton())

    expect(await screen.findByRole("alert")).toHaveTextContent("Sai tài khoản hoặc mật khẩu")
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Sai tài khoản hoặc mật khẩu")

    expect(getUsernameInput()).toHaveAttribute("aria-invalid", "true")
    expect(getPasswordInput()).toHaveAttribute("aria-invalid", "true")
  })

  it("handles network error gracefully", async () => {
    ;(globalThis.fetch as unknown as FetchMock).mockRejectedValue(new Error("Network"))

    renderWithProviders(<DangNhapPage />)

    const user = await fillForm("user1", "pw1")
    await user.click(getSubmitButton())

    expect(await screen.findByRole("alert")).toHaveTextContent("Không thể kết nối máy chủ")
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Không thể kết nối máy chủ")
  })

  it("treats invalid JSON response as error and shows fallback message", async () => {
    ;(globalThis.fetch as unknown as FetchMock).mockResolvedValue(createJsonResponseThatThrows())

    renderWithProviders(<DangNhapPage />)

    const user = await fillForm("user1", "pw1")
    await user.click(getSubmitButton())

    expect(await screen.findByRole("alert")).toHaveTextContent("Đăng nhập thất bại")
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Đăng nhập thất bại")
  })

  it("supports submitting with Enter key", async () => {
    ;(globalThis.fetch as unknown as FetchMock).mockResolvedValue(
      createJsonResponse({ message: "Đăng nhập thành công" }, { ok: true, status: 200 })
    )

    renderWithProviders(<DangNhapPage />)

    const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })
    await user.type(getUsernameInput(), "user1")
    await user.type(getPasswordInput(), "pw1{enter}")

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    })
  })

  it("prevents double submission while submitting", async () => {
    ;(globalThis.fetch as unknown as FetchMock).mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(createJsonResponse({ message: "Đăng nhập thành công" })), 50))
    )

    renderWithProviders(<DangNhapPage />)

    const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime })
    await user.type(getUsernameInput(), "user1")
    await user.type(getPasswordInput(), "pw1")

    const button = getSubmitButton()
    await user.dblClick(button)

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    })
  })

  it("uses NEXT_PUBLIC_LOGIN_REDIRECT_DELAY_MS when set", async () => {
    vi.stubEnv("NEXT_PUBLIC_LOGIN_REDIRECT_DELAY_MS", "100")

    ;(globalThis.fetch as unknown as FetchMock).mockResolvedValue(
      createJsonResponse({ message: "Đăng nhập thành công" }, { ok: true, status: 200 })
    )

    renderWithProviders(<DangNhapPage />)

    const setTimeoutSpy = vi.spyOn(window, "setTimeout")

    const user = await fillForm("user1", "pw1")
    await user.click(getSubmitButton())

    await waitFor(() => {
      expect(vi.mocked(toast.success)).toHaveBeenCalled()
    })

    const redirectTimeoutCall = setTimeoutSpy.mock.calls.find(([, delay]) => delay === 100)
    expect(redirectTimeoutCall).toBeTruthy()
    ;(redirectTimeoutCall![0] as unknown as () => void)()
    expect(mockPush).toHaveBeenCalledWith("/trang-chu")

    setTimeoutSpy.mockRestore()
  })
})
