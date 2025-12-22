"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { ChevronDown, ChevronUp, User, Settings, Loader2 } from "lucide-react"

import {
  setRouter,
  getClientAuthService,
  getAuthenticatedFetch,
} from "@/lib/auth/client"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardAction,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

// Types for API response
type UserPublic = {
  maNguoiDung: string
  hoTen: string
  maVaiTro: string
  tenDangNhap: string
}

type SinhVienInfo = {
  maSinhVien: string
  maXaPhuongQueQuan?: string
  maNganh: string
} | null

type MeResponse = {
  thongTinCoBan: UserPublic
  sinhVien?: SinhVienInfo
}

type DiaChiInfo = {
  tenXaPhuong: string
  tenTinhThanh: string | null
  vungSauVungXa: boolean
}

// Password form field errors
type PasswordFieldErrors = {
  matKhauHienTai?: string
  matKhauMoi?: string
  xacNhanMatKhau?: string
  form?: string
}

export default function ThongTinPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // User data state
  const [userData, setUserData] = React.useState<MeResponse | null>(null)
  const [isLoadingUser, setIsLoadingUser] = React.useState(false)
  const [userError, setUserError] = React.useState<string | null>(null)

  // Geographic info state (quê quán)
  const [diaChi, setDiaChi] = React.useState<DiaChiInfo | null>(null)
  const [isLoadingDiaChi, setIsLoadingDiaChi] = React.useState(false)
  const [diaChiError, setDiaChiError] = React.useState<string | null>(null)

  // Collapsible states (default expanded)
  const [infoExpanded, setInfoExpanded] = React.useState(true)
  const [settingsExpanded, setSettingsExpanded] = React.useState(true)

  // Password form state
  const [matKhauHienTai, setMatKhauHienTai] = React.useState("")
  const [matKhauMoi, setMatKhauMoi] = React.useState("")
  const [xacNhanMatKhau, setXacNhanMatKhau] = React.useState("")
  const [passwordErrors, setPasswordErrors] = React.useState<PasswordFieldErrors>({})
  const [isChangingPassword, setIsChangingPassword] = React.useState(false)

  // Initialize router for auth client and check authentication
  React.useEffect(() => {
    setRouter(router)

    const checkAuth = async () => {
      try {
        const authService = getClientAuthService()
        const result = await authService.ensureAuthenticated()
        if (result.ok) {
          setIsAuthenticated(true)
        }
        // If not ok, the auth service will handle redirect
      } catch {
        // Auth service handles redirect on failure
      } finally {
        setIsAuthChecking(false)
      }
    }

    checkAuth()
  }, [router])

  // Fetch user data after authentication is confirmed
  const fetchUserData = React.useCallback(async () => {
    setIsLoadingUser(true)
    setUserError(null)

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/me", {
        method: "GET",
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        const message = data?.message ?? "Không thể tải thông tin người dùng"
        setUserError(message)
        toast.error(message)
        return
      }

      const data: MeResponse = await response.json()
      setUserData(data)
    } catch {
      const message = "Không thể kết nối máy chủ"
      setUserError(message)
      toast.error(message)
    } finally {
      setIsLoadingUser(false)
    }
  }, [])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchUserData()
    }
  }, [isAuthenticated, fetchUserData])

  // Fetch geographic info for student's hometown
  React.useEffect(() => {
    if (
      !userData ||
      userData.thongTinCoBan.maVaiTro !== "SINHVIEN" ||
      !userData.sinhVien ||
      !userData.sinhVien.maXaPhuongQueQuan
    ) {
      setDiaChi(null)
      setDiaChiError(null)
      setIsLoadingDiaChi(false)
      return
    }

    const controller = new AbortController()

    const fetchDiaChi = async () => {
      setIsLoadingDiaChi(true)
      setDiaChiError(null)

      try {
        const res = await fetch(
          `/api/dia-chi?maXaPhuong=${encodeURIComponent(
            userData.sinhVien!.maXaPhuongQueQuan!,
          )}`,
          { signal: controller.signal },
        )

        if (!res.ok) {
          const data = await res.json().catch(() => null)
          const message =
            data?.message ?? "Không thể tải thông tin địa chỉ quê quán"
          setDiaChiError(message)
          // Không toast lỗi nhỏ này để tránh làm phiền, chỉ hiển thị inline
          setDiaChi(null)
          return
        }

        const data: DiaChiInfo = await res.json()
        setDiaChi(data)
      } catch (error) {
        if ((error as Error).name === "AbortError") return
        const message = "Không thể kết nối máy chủ để tải địa chỉ quê quán"
        setDiaChiError(message)
        setDiaChi(null)
      } finally {
        setIsLoadingDiaChi(false)
      }
    }

    fetchDiaChi()

    return () => {
      controller.abort()
    }
  }, [userData])

  // Password validation
  const validatePassword = React.useCallback((): PasswordFieldErrors => {
    const errors: PasswordFieldErrors = {}

    if (!matKhauHienTai.trim()) {
      errors.matKhauHienTai = "Vui lòng nhập mật khẩu hiện tại"
    }

    if (!matKhauMoi.trim()) {
      errors.matKhauMoi = "Vui lòng nhập mật khẩu mới"
    }

    if (!xacNhanMatKhau.trim()) {
      errors.xacNhanMatKhau = "Vui lòng xác nhận mật khẩu mới"
    } else if (xacNhanMatKhau !== matKhauMoi) {
      errors.xacNhanMatKhau = "Mật khẩu xác nhận không khớp"
    }

    return errors
  }, [matKhauHienTai, matKhauMoi, xacNhanMatKhau])

  // Handle password change
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isChangingPassword) return

    const errors = validatePassword()
    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors)
      return
    }

    setPasswordErrors({})
    setIsChangingPassword(true)

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/doi-mat-khau", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matKhauHienTai: matKhauHienTai.trim(),
          matKhauMoi: matKhauMoi.trim(),
        }),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        const message = data?.message ?? "Đổi mật khẩu thất bại"
        setPasswordErrors({ form: message })
        toast.error(message)
        return
      }

      // Success - clear form and show toast
      setMatKhauHienTai("")
      setMatKhauMoi("")
      setXacNhanMatKhau("")
      toast.success("Đổi mật khẩu thành công")
    } catch {
      const message = "Không thể kết nối máy chủ"
      setPasswordErrors({ form: message })
      toast.error(message)
    } finally {
      setIsChangingPassword(false)
    }
  }

  // Clear field error on input change
  const clearPasswordError = (field: keyof PasswordFieldErrors) => {
    setPasswordErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      delete next.form
      return next
    })
  }

  // Show loading state while checking auth
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  // If not authenticated, auth service will redirect - show nothing
  if (!isAuthenticated) {
    return null
  }

  const isStudent = userData?.thongTinCoBan.maVaiTro === "SINHVIEN"

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 md:py-10">
        {/* Page header */}
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">
            Thông tin cá nhân
          </h1>
          <p className="mt-1 text-sm md:text-base text-muted-foreground">
            Quản lý thông tin tài khoản và cài đặt bảo mật
          </p>
        </div>

        {/* Main content grid */}
        <div className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-4 md:gap-6 items-start">
          {/* User Information Section */}
          <Card className="shadow-md">
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="size-5 text-primary" />
                <CardTitle className="text-xl md:text-2xl">
                  Thông tin người dùng
                </CardTitle>
              </div>
              <CardDescription>
                Thông tin tài khoản{isStudent ? " và sinh viên" : ""}
              </CardDescription>
              <CardAction>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setInfoExpanded(!infoExpanded)}
                  aria-expanded={infoExpanded}
                  aria-controls="user-info-content"
                  className="text-muted-foreground hover:text-foreground"
                >
                  {infoExpanded ? (
                    <>
                      <span className="text-xs mr-1">Thu gọn</span>
                      <ChevronUp className="size-4" />
                    </>
                  ) : (
                    <>
                      <span className="text-xs mr-1">Mở rộng</span>
                      <ChevronDown className="size-4" />
                    </>
                  )}
                </Button>
              </CardAction>
            </CardHeader>

            <div
              id="user-info-content"
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                infoExpanded ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <CardContent>
                {isLoadingUser ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="size-6 animate-spin text-primary" />
                  </div>
                ) : userError ? (
                  <div className="text-center py-6">
                    <p className="text-destructive text-sm mb-3">{userError}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={fetchUserData}
                    >
                      Thử lại
                    </Button>
                  </div>
                ) : userData ? (
                  <div className="space-y-6">
                    {/* Basic user info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <InfoField
                        label="Tên đăng nhập"
                        value={userData.thongTinCoBan.tenDangNhap}
                      />
                      <InfoField
                        label="Họ và tên"
                        value={userData.thongTinCoBan.hoTen}
                      />
                      <InfoField
                        label="Mã người dùng"
                        value={userData.thongTinCoBan.maNguoiDung}
                      />
                      <InfoField
                        label="Vai trò"
                        value={formatRole(userData.thongTinCoBan.maVaiTro)}
                        valueClassName="text-primary font-semibold"
                      />
                    </div>

                    {/* Student-specific info */}
                    {isStudent && userData.sinhVien && (
                      <div className="mt-4 pt-4 border-t border-border">
                        <h3 className="text-sm font-semibold text-foreground mb-3 uppercase tracking-wide">
                          Thông tin sinh viên
                        </h3>
                        <div className="bg-muted/30 rounded-lg p-4 border border-border/50">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <InfoField
                              label="Mã sinh viên"
                              value={userData.sinhVien.maSinhVien}
                              valueClassName="font-mono text-primary"
                            />
                            <InfoField
                              label="Ngành"
                              value={userData.sinhVien.maNganh}
                            />
                            {userData.sinhVien.maXaPhuongQueQuan && (
                              <InfoField
                                label="Quê quán"
                                value={
                                  isLoadingDiaChi
                                    ? "Đang tải..."
                                    : diaChi
                                      ? diaChi.tenTinhThanh
                                        ? `${diaChi.tenXaPhuong}, ${diaChi.tenTinhThanh}`
                                        : diaChi.tenXaPhuong
                                      : diaChiError
                                        ? "Không thể tải thông tin"
                                        : "Không có dữ liệu"
                                }
                                className="sm:col-span-2"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </CardContent>
            </div>
          </Card>

          {/* Settings Section */}
          <Card className="shadow-md">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Settings className="size-5 text-primary" />
                <CardTitle className="text-xl md:text-2xl">
                  Cài đặt tài khoản
                </CardTitle>
              </div>
              <CardDescription>
                Quản lý bảo mật và mật khẩu
              </CardDescription>
              <CardAction>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSettingsExpanded(!settingsExpanded)}
                  aria-expanded={settingsExpanded}
                  aria-controls="settings-content"
                  className="text-muted-foreground hover:text-foreground"
                >
                  {settingsExpanded ? (
                    <>
                      <span className="text-xs mr-1">Thu gọn</span>
                      <ChevronUp className="size-4" />
                    </>
                  ) : (
                    <>
                      <span className="text-xs mr-1">Mở rộng</span>
                      <ChevronDown className="size-4" />
                    </>
                  )}
                </Button>
              </CardAction>
            </CardHeader>

            <div
              id="settings-content"
              className={`overflow-hidden transition-all duration-300 ease-in-out ${
                settingsExpanded ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
                    Đổi mật khẩu
                  </h3>

                  <div className="space-y-1">
                    <Label
                      htmlFor="current-password"
                      className="text-xs md:text-sm text-muted-foreground"
                    >
                      Mật khẩu hiện tại
                    </Label>
                    <Input
                      id="current-password"
                      type="password"
                      autoComplete="current-password"
                      placeholder="Nhập mật khẩu hiện tại"
                      value={matKhauHienTai}
                      onChange={(e) => {
                        setMatKhauHienTai(e.target.value)
                        clearPasswordError("matKhauHienTai")
                      }}
                      aria-invalid={Boolean(passwordErrors.matKhauHienTai)}
                      aria-describedby={
                        passwordErrors.matKhauHienTai
                          ? "current-password-error"
                          : undefined
                      }
                      className="border-primary/30 placeholder:text-muted-foreground/60 placeholder:text-xs"
                    />
                    {passwordErrors.matKhauHienTai && (
                      <p
                        id="current-password-error"
                        className="text-xs text-destructive"
                      >
                        {passwordErrors.matKhauHienTai}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor="new-password"
                      className="text-xs md:text-sm text-muted-foreground"
                    >
                      Mật khẩu mới
                    </Label>
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Nhập mật khẩu mới"
                      value={matKhauMoi}
                      onChange={(e) => {
                        setMatKhauMoi(e.target.value)
                        clearPasswordError("matKhauMoi")
                      }}
                      aria-invalid={Boolean(passwordErrors.matKhauMoi)}
                      aria-describedby={
                        passwordErrors.matKhauMoi
                          ? "new-password-error"
                          : undefined
                      }
                      className="border-primary/30 placeholder:text-muted-foreground/60 placeholder:text-xs"
                    />
                    {passwordErrors.matKhauMoi && (
                      <p
                        id="new-password-error"
                        className="text-xs text-destructive"
                      >
                        {passwordErrors.matKhauMoi}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor="confirm-password"
                      className="text-xs md:text-sm text-muted-foreground"
                    >
                      Xác nhận mật khẩu mới
                    </Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Nhập lại mật khẩu mới"
                      value={xacNhanMatKhau}
                      onChange={(e) => {
                        setXacNhanMatKhau(e.target.value)
                        clearPasswordError("xacNhanMatKhau")
                      }}
                      aria-invalid={Boolean(passwordErrors.xacNhanMatKhau)}
                      aria-describedby={
                        passwordErrors.xacNhanMatKhau
                          ? "confirm-password-error"
                          : undefined
                      }
                      className="border-primary/30 placeholder:text-muted-foreground/60 placeholder:text-xs"
                    />
                    {passwordErrors.xacNhanMatKhau && (
                      <p
                        id="confirm-password-error"
                        className="text-xs text-destructive"
                      >
                        {passwordErrors.xacNhanMatKhau}
                      </p>
                    )}
                  </div>

                  {passwordErrors.form && (
                    <p role="alert" className="text-xs text-destructive">
                      {passwordErrors.form}
                    </p>
                  )}

                  <Button
                    type="submit"
                    className="w-full mt-2"
                    disabled={isChangingPassword}
                  >
                    {isChangingPassword ? (
                      <>
                        <Loader2 className="size-4 animate-spin mr-2" />
                        Đang đổi mật khẩu...
                      </>
                    ) : (
                      "Đổi mật khẩu"
                    )}
                  </Button>
                </form>
              </CardContent>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Helper component for displaying info fields
function InfoField({
  label,
  value,
  className,
  valueClassName,
}: {
  label: string
  value: string
  className?: string
  valueClassName?: string
}) {
  return (
    <div className={className}>
      <p className="text-xs md:text-sm text-muted-foreground uppercase tracking-wide mb-0.5">
        {label}
      </p>
      <p className={`text-sm md:text-base font-medium text-foreground ${valueClassName ?? ""}`}>
        {value}
      </p>
    </div>
  )
}

// Format role for display
function formatRole(maVaiTro: string): string {
  const roleMap: Record<string, string> = {
    SINHVIEN: "Sinh viên",
    GIANGVIEN: "Giảng viên",
    ADMIN: "Quản trị viên",
    PHONGDAOTAO: "Phòng đào tạo",
  }
  return roleMap[maVaiTro] ?? maVaiTro
}

