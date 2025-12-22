"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { SessionValidator } from "@/lib/auth/client"

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const DEFAULT_POST_LOGIN_DELAY_MS = 2000

function getPostLoginDelayMs() {
  const raw = process.env.NEXT_PUBLIC_LOGIN_REDIRECT_DELAY_MS
  const parsed = raw ? Number.parseInt(raw, 10) : Number.NaN
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_POST_LOGIN_DELAY_MS
}

function sanitizeRedirectPath(value: string | null): string | null {
  if (!value) return null
  if (!value.startsWith("/")) return null
  // Prevent protocol-relative URLs ("//evil.com")
  if (value.startsWith("//")) return null
  return value
}

type FieldErrors = {
  username?: string
  password?: string
  form?: string
}

type InvalidFields = {
  username: boolean
  password: boolean
}

export default function DangNhapPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const redirectTo = React.useMemo(() => {
    return sanitizeRedirectPath(searchParams.get("redirect")) ?? "/trang-chu"
  }, [searchParams])

  const [username, setUsername] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [errors, setErrors] = React.useState<FieldErrors>({})
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isRedirecting, setIsRedirecting] = React.useState(false)
  const [invalidFields, setInvalidFields] = React.useState<InvalidFields>({
    username: false,
    password: false,
  })

  const hasRedirectedRef = React.useRef(false)

  const usernameErrorMessage = errors.username?.trim() ? errors.username : undefined
  const passwordErrorMessage = errors.password?.trim() ? errors.password : undefined

  const postLoginDelayMs = React.useMemo(() => getPostLoginDelayMs(), [])

  // Check authentication status on mount and redirect if already logged in
  React.useEffect(() => {
    // Prevent multiple redirects
    if (hasRedirectedRef.current) return

    const sessionValidator = new SessionValidator()
    
    sessionValidator
      .validate()
      .then((result) => {
        // Only redirect if check succeeds and user is authenticated
        if (result.ok && result.value.authenticated && !hasRedirectedRef.current) {
          hasRedirectedRef.current = true
          router.push(redirectTo)
        }
      })
      .catch(() => {
        // Silently ignore errors - allow user to proceed with login form
      })
  }, [router, redirectTo])

  const clearInvalidField = React.useCallback((key: keyof InvalidFields) => {
    setInvalidFields((prev) => (prev[key] ? { ...prev, [key]: false } : prev))
  }, [])

  const clearError = React.useCallback((key: keyof FieldErrors) => {
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }, [])

  const validate = React.useCallback((): FieldErrors => {
    const next: FieldErrors = {}

    if (!username.trim()) next.username = "Vui lòng nhập tên đăng nhập"
    if (!password) next.password = "Vui lòng nhập mật khẩu"

    return next
  }, [password, username])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (isSubmitting || isRedirecting) return

    const validation = validate()
    if (validation.username || validation.password) {
      setErrors(validation)
      setInvalidFields({
        username: Boolean(validation.username),
        password: Boolean(validation.password),
      })
      return
    }

    setErrors({})
    setInvalidFields({ username: false, password: false })
    setIsSubmitting(true)

    try {
      const res = await fetch("/api/dang-nhap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ tenDangNhap: username.trim(), matKhau: password }),
      })

      const data = (await res.json().catch(() => null)) as
        | { message?: string; code?: string }
        | null

      if (!res.ok) {
        const message = data?.message ?? "Đăng nhập thất bại"
        // Login failed: show form-level error + highlight fields without showing
        // any field-level error text.
        setErrors({ form: message })
        setInvalidFields({ username: true, password: true })
        toast.error(message)
        setIsSubmitting(false)
        return
      }

      setIsRedirecting(true)
      router.push(redirectTo)
    } catch {
      const message = "Không thể kết nối máy chủ"
      setErrors({ form: message })
      setInvalidFields({ username: true, password: true })
      toast.error(message)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <Card className="w-full max-w-md shadow-xl rounded-2xl border-border/60 animate-in fade-in zoom-in-95">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold tracking-tight">
            Đăng nhập
          </CardTitle>
          <CardDescription>
            Nhập thông tin để truy cập hệ thống đăng ký học phần
          </CardDescription>
        </CardHeader>

        <form onSubmit={onSubmit} className="contents">
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="username" className="font-semibold text-sm">
                Tên đăng nhập
              </Label>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                placeholder="Nhập tên đăng nhập"
                className="border-primary/30 rounded-[10px] placeholder:text-muted-foreground/60 placeholder:text-xs"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value)
                  clearError("username")
                  clearError("form")
                  clearInvalidField("username")
                }}
                aria-invalid={invalidFields.username || Boolean(usernameErrorMessage)}
                aria-describedby={usernameErrorMessage ? "username-error" : undefined}
              />
              {usernameErrorMessage ? (
                <p
                  id="username-error"
                  className="text-xs leading-snug text-destructive"
                >
                  {usernameErrorMessage}
                </p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label htmlFor="password" className="font-semibold text-sm">
                Mật khẩu
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Nhập mật khẩu"
                className="border-primary/30 rounded-[10px] placeholder:text-muted-foreground/60 placeholder:text-xs"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  clearError("password")
                  clearError("form")
                  clearInvalidField("password")
                }}
                aria-invalid={invalidFields.password || Boolean(passwordErrorMessage)}
                aria-describedby={passwordErrorMessage ? "password-error" : undefined}
              />
              {passwordErrorMessage ? (
                <p
                  id="password-error"
                  className="text-xs leading-snug text-destructive"
                >
                  {passwordErrorMessage}
                </p>
              ) : null}
            </div>

            <div className="min-h-[20px]">
              {errors.form ? (
                <p role="alert" className="text-xs text-destructive leading-snug">
                  {errors.form}
                </p>
              ) : redirectTo !== "/trang-chu" ? (
                <p className="text-xs text-muted-foreground leading-snug">
                  Sau khi đăng nhập, bạn sẽ được chuyển tới <b>{redirectTo}</b>
                </p>
              ) : null}
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-3">
            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting || isRedirecting}
            >
              {isRedirecting
                ? "Đang chuyển hướng..."
                : isSubmitting
                  ? "Đang đăng nhập..."
                  : "Đăng nhập"}
            </Button>

          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
