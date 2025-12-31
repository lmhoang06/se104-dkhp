"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  FileText,
  Loader2,
  AlertCircle,
  ChevronRight,
  CreditCard,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Banknote,
  AlertTriangle,
  Calendar,
} from "lucide-react"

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
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

// ============================================================================
// CONFIGURABLE CONSTANTS
// ============================================================================

/** Duration in seconds for the pseudo payment countdown. Adjust as needed. */
const PSEUDO_PAYMENT_COUNTDOWN_SECONDS = 10

// ============================================================================
// TYPES
// ============================================================================

type ThongTinHocPhi = {
  maPhieu: string
  ngayLap: string | null
  maHocKy: string
  namHoc: number
  maSinhVien: string
  ctPhieuDangKyHocPhan: Array<{
    maMonHoc: string
    soTinChi: number
    monHoc?: {
      tenMonHoc: string
      maLoaiMonHoc: string
    }
  }>
  SoTienDangKy: number
  SoTienPhaiDong: number
  SoTienConLai: number
}

type PhieuThuHocPhiResult = {
  maPhieu: string
  maPhieuDangKyHocPhan: string
  maSinhVien: string
  ngayLap: string | null
  soTienThu: string
}

type PaymentStep = "select" | "pseudo-payment" | "success" | "error"

type HanDongHocPhi = {
  maThoiHan: string
  maHocKy: string
  namHoc: number
  thoiHanDong: string | null
  hocKy: {
    maHocKy: string
    tenHocKy: string
  } | null
}

// ============================================================================
// COMPONENT
// ============================================================================

export default function ThanhToanHocPhiPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // Data state
  const [thongTinList, setThongTinList] = React.useState<ThongTinHocPhi[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  
  // Deadline state
  const [deadlines, setDeadlines] = React.useState<HanDongHocPhi[]>([])
  const [, setIsLoadingDeadlines] = React.useState(false)

  // Selection state
  const [selectedPhieuId, setSelectedPhieuId] = React.useState<string | null>(null)
  const [searchQuery, setSearchQuery] = React.useState("")

  // Payment state
  const [paymentStep, setPaymentStep] = React.useState<PaymentStep>("select")
  const [amountInput, setAmountInput] = React.useState("")
  const [amountError, setAmountError] = React.useState<string | null>(null)
  const [countdown, setCountdown] = React.useState(PSEUDO_PAYMENT_COUNTDOWN_SECONDS)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [paymentResult, setPaymentResult] = React.useState<PhieuThuHocPhiResult | null>(null)
  const [paymentError, setPaymentError] = React.useState<string | null>(null)

  // Countdown interval ref
  const countdownRef = React.useRef<NodeJS.Timeout | null>(null)
  // Prevent duplicate submissions
  const hasSubmittedRef = React.useRef(false)
  // Store the amount at time of proceeding to payment (to avoid stale closure issues)
  const paymentAmountRef = React.useRef<number>(0)

  // Initialize router and check auth
  React.useEffect(() => {
    setRouter(router)
    const checkAuth = async () => {
      try {
        const authService = getClientAuthService()
        const result = await authService.ensureAuthenticated()
        if (result.ok) {
          setIsAuthenticated(true)
        }
      } catch {
        // Handled by auth service
      } finally {
        setIsAuthChecking(false)
      }
    }
    checkAuth()
  }, [router])

  // Fetch tuition data
  const fetchData = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/thong-tin-hoc-phi")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải dữ liệu")
        return
      }

      const data: ThongTinHocPhi[] = await response.json()
      // Only show items with remaining balance
      const withBalance = data.filter((item) => item.SoTienConLai > 0)
      setThongTinList(withBalance)

      // Auto-select first if none selected
      if (withBalance.length > 0 && !selectedPhieuId) {
        setSelectedPhieuId(withBalance[0].maPhieu)
      }
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [selectedPhieuId])

  // Fetch deadline data
  const fetchDeadlines = React.useCallback(async () => {
    setIsLoadingDeadlines(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/lay-han-dong-hoc-phi")

      if (!response.ok) {
        // Silently fail - deadline is not critical
        return
      }

      const data = await response.json()
      if (data.data && Array.isArray(data.data)) {
        setDeadlines(data.data)
      }
    } catch {
      // Silently fail - deadline is not critical
    } finally {
      setIsLoadingDeadlines(false)
    }
  }, [])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchData()
      fetchDeadlines()
    }
  }, [isAuthenticated, fetchData, fetchDeadlines])

  // Cleanup countdown on unmount
  React.useEffect(() => {
    return () => {
      if (countdownRef.current) {
        clearInterval(countdownRef.current)
      }
    }
  }, [])

  // Selected item
  const selectedThongTin = React.useMemo(() => {
    return thongTinList.find((p) => p.maPhieu === selectedPhieuId) || null
  }, [thongTinList, selectedPhieuId])

  // Filtered list
  const filteredThongTin = React.useMemo(() => {
    return thongTinList.filter(
      (item) =>
        item.maPhieu.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.maHocKy.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.namHoc.toString().includes(searchQuery)
    )
  }, [thongTinList, searchQuery])

  // Helpers
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount)
  }

  const calculateTotalCredits = (item: ThongTinHocPhi) => {
    return item.ctPhieuDangKyHocPhan.reduce((sum, ct) => sum + ct.soTinChi, 0)
  }

  // Deadline helpers
  const isDeadlinePassed = (deadlineDate: string | null): boolean => {
    if (!deadlineDate) return false
    const deadline = new Date(deadlineDate)
    const now = new Date()
    // Set time to start of day for comparison
    deadline.setHours(0, 0, 0, 0)
    now.setHours(0, 0, 0, 0)
    return deadline < now
  }

  const formatDeadlineDate = (date: string | null): string => {
    if (!date) return "Chưa có thông tin"
    return new Date(date).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  // Get relevant deadline for selected item or current HocKy deadline
  // Note: API always returns the current HocKy's deadline (HanDongHocPhi)
  const relevantDeadline = React.useMemo(() => {
    if (deadlines.length === 0) return null
    
    // If there's a selected item, try to find matching deadline by HocKy
    if (selectedThongTin) {
      const matching = deadlines.find(
        (d) => d.maHocKy === selectedThongTin.maHocKy && d.namHoc === selectedThongTin.namHoc
      )
      if (matching) return matching
    }
    
    // Otherwise return current HocKy's deadline (first/only item from API)
    return deadlines[0]
  }, [deadlines, selectedThongTin])

  // Validation
  const validateAmount = (value: string): string | null => {
    if (!selectedThongTin) return "Vui lòng chọn một phiếu đăng ký"

    const num = parseFloat(value.replace(/,/g, ""))
    if (isNaN(num) || value.trim() === "") {
      return "Vui lòng nhập số tiền hợp lệ"
    }
    if (num <= 0) {
      return "Số tiền phải lớn hơn 0"
    }
    if (num > selectedThongTin.SoTienConLai) {
      return `Số tiền không được vượt quá ${formatCurrency(selectedThongTin.SoTienConLai)}`
    }
    return null
  }

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setAmountInput(value)
    if (value.trim()) {
      setAmountError(validateAmount(value))
    } else {
      setAmountError(null)
    }
  }

  const parsedAmount = React.useMemo(() => {
    const num = parseFloat(amountInput.replace(/,/g, ""))
    return isNaN(num) ? 0 : num
  }, [amountInput])

  const canProceed =
    selectedThongTin && amountInput.trim() && !amountError && parsedAmount > 0

  // Start pseudo payment
  const handleProceedToPayment = () => {
    const err = validateAmount(amountInput)
    if (err) {
      setAmountError(err)
      return
    }
    // Store the amount at time of proceeding
    paymentAmountRef.current = parsedAmount
    // Reset submission flag
    hasSubmittedRef.current = false
    setPaymentStep("pseudo-payment")
    setCountdown(PSEUDO_PAYMENT_COUNTDOWN_SECONDS)
    startCountdown()
  }

  // Countdown logic
  const startCountdown = () => {
    if (countdownRef.current) clearInterval(countdownRef.current)

    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current)
          submitPayment()
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  const cancelPayment = () => {
    if (countdownRef.current) clearInterval(countdownRef.current)
    // Mark as submitted to prevent any pending callback from firing
    hasSubmittedRef.current = true
    setPaymentStep("select")
    setCountdown(PSEUDO_PAYMENT_COUNTDOWN_SECONDS)
  }

  // Submit payment
  const submitPayment = async () => {
    // Prevent duplicate submissions
    if (hasSubmittedRef.current) return
    if (!selectedThongTin) return
    
    // Mark as submitted immediately
    hasSubmittedRef.current = true

    setIsSubmitting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/lap-phieu-thu-hoc-phi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maPhieuDangKyHocPhan: selectedThongTin.maPhieu,
          soTienThu: paymentAmountRef.current,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setPaymentError(data?.message ?? "Thanh toán thất bại")
        setPaymentStep("error")
        return
      }

      setPaymentResult(data.data)
      setPaymentStep("success")
    } catch {
      setPaymentError("Không thể kết nối máy chủ")
      setPaymentStep("error")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Reset to make another payment
  const handleNewPayment = () => {
    setPaymentStep("select")
    setAmountInput("")
    setAmountError(null)
    setPaymentResult(null)
    setPaymentError(null)
    setCountdown(PSEUDO_PAYMENT_COUNTDOWN_SECONDS)
    // Reset refs
    hasSubmittedRef.current = false
    paymentAmountRef.current = 0
    // Refresh data to get updated balances
    fetchData()
  }

  // Loading state
  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) return null

  // ============================================================================
  // RENDER: Pseudo Payment Step
  // ============================================================================
  if (paymentStep === "pseudo-payment") {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex items-center justify-center">
        <Card className="w-full max-w-lg shadow-xl border-primary/20 overflow-hidden">
          <div className="bg-gradient-to-r from-primary/10 to-primary/5 border-b border-primary/10 p-6 text-center">
            <div className="inline-flex items-center justify-center size-16 rounded-full bg-primary/10 mb-4">
              <Clock className="size-8 text-primary animate-pulse" />
            </div>
            <CardTitle className="text-2xl">Đang xử lý thanh toán</CardTitle>
            <CardDescription className="mt-2">
              Vui lòng chờ trong giây lát...
            </CardDescription>
          </div>

          <CardContent className="p-6 space-y-6">
            {/* Warning banner */}
            <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <AlertTriangle className="size-5 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-800 dark:text-amber-200">
                <p className="font-semibold">Đây là trang thanh toán giả lập</p>
                <p className="text-xs mt-1 opacity-80">
                  Không có giao dịch thực tế nào được thực hiện. Phiếu thu sẽ
                  được tạo tự động sau khi đếm ngược kết thúc.
                </p>
              </div>
            </div>

            {/* Payment summary */}
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Mã phiếu ĐKHP</span>
                <span className="font-mono font-bold text-primary">
                  {selectedThongTin?.maPhieu}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Học kỳ</span>
                <span className="font-medium">
                  {selectedThongTin?.maHocKy} - {selectedThongTin?.namHoc}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground">Số tiền thanh toán</span>
                <span className="text-lg font-bold text-primary">
                  {formatCurrency(parsedAmount)}
                </span>
              </div>
            </div>

            {/* Countdown */}
            <div className="text-center py-6">
              <div className="text-6xl font-bold text-primary tabular-nums">
                {countdown}
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                giây còn lại
              </p>
            </div>

            {/* Cancel button */}
            <Button
              variant="outline"
              className="w-full"
              onClick={cancelPayment}
              disabled={isSubmitting}
            >
              <XCircle className="size-4 mr-2" />
              Hủy thanh toán
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ============================================================================
  // RENDER: Success Step
  // ============================================================================
  if (paymentStep === "success" && paymentResult) {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex items-center justify-center">
        <Card className="w-full max-w-lg shadow-xl border-green-200 dark:border-green-800 overflow-hidden">
          <div className="bg-gradient-to-r from-green-100 to-green-50 dark:from-green-950/50 dark:to-green-950/30 border-b border-green-200 dark:border-green-800 p-6 text-center">
            <div className="inline-flex items-center justify-center size-16 rounded-full bg-green-100 dark:bg-green-900 mb-4">
              <CheckCircle2 className="size-8 text-green-600 dark:text-green-400" />
            </div>
            <CardTitle className="text-2xl text-green-800 dark:text-green-200">
              Thanh toán thành công!
            </CardTitle>
            <CardDescription className="mt-2 text-green-700 dark:text-green-300">
              Phiếu thu học phí đã được tạo
            </CardDescription>
          </div>

          <CardContent className="p-6 space-y-6">
            {/* Receipt details */}
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Mã phiếu thu</span>
                <span className="font-mono font-bold text-primary">
                  {paymentResult.maPhieu}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Mã phiếu ĐKHP</span>
                <span className="font-mono font-medium">
                  {paymentResult.maPhieuDangKyHocPhan}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-border">
                <span className="text-sm text-muted-foreground">Ngày lập</span>
                <span className="font-medium">
                  {paymentResult.ngayLap
                    ? new Date(paymentResult.ngayLap).toLocaleDateString("vi-VN", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "Hôm nay"}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground">Số tiền thu</span>
                <span className="text-lg font-bold text-green-600 dark:text-green-400">
                  {formatCurrency(
                    paymentResult.soTienThu 
                      ? (typeof paymentResult.soTienThu === 'string' 
                          ? parseFloat(paymentResult.soTienThu) || paymentAmountRef.current
                          : Number(paymentResult.soTienThu) || paymentAmountRef.current)
                      : paymentAmountRef.current
                  )}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <Button onClick={handleNewPayment} className="w-full">
                <Banknote className="size-4 mr-2" />
                Thanh toán tiếp
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => router.push("/thong-tin-hoc-phi")}
              >
                <FileText className="size-4 mr-2" />
                Xem thông tin học phí
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ============================================================================
  // RENDER: Error Step
  // ============================================================================
  if (paymentStep === "error") {
    return (
      <div className="min-h-screen bg-background p-4 md:p-8 flex items-center justify-center">
        <Card className="w-full max-w-lg shadow-xl border-destructive/30 overflow-hidden">
          <div className="bg-gradient-to-r from-destructive/10 to-destructive/5 border-b border-destructive/20 p-6 text-center">
            <div className="inline-flex items-center justify-center size-16 rounded-full bg-destructive/10 mb-4">
              <XCircle className="size-8 text-destructive" />
            </div>
            <CardTitle className="text-2xl text-destructive">
              Thanh toán thất bại
            </CardTitle>
            <CardDescription className="mt-2">
              Đã xảy ra lỗi trong quá trình xử lý
            </CardDescription>
          </div>

          <CardContent className="p-6 space-y-6">
            <div className="p-4 rounded-lg bg-destructive/5 border border-destructive/10">
              <p className="text-sm text-destructive font-medium">
                {paymentError || "Đã xảy ra lỗi không xác định"}
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Button onClick={handleNewPayment} className="w-full">
                <ArrowLeft className="size-4 mr-2" />
                Thử lại
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ============================================================================
  // RENDER: Selection Step (Default)
  // ============================================================================
  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Deadline Notification - Only show if there's remaining tuition */}
        {relevantDeadline && thongTinList.length > 0 && (
          <div
            className={cn(
              "flex items-start gap-3 p-4 rounded-lg border",
              isDeadlinePassed(relevantDeadline.thoiHanDong)
                ? "bg-destructive/5 border-destructive/30 dark:bg-destructive/10"
                : "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800"
            )}
          >
            {isDeadlinePassed(relevantDeadline.thoiHanDong) ? (
              <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
            ) : (
              <Calendar className="size-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <p
                className={cn(
                  "font-semibold text-sm",
                  isDeadlinePassed(relevantDeadline.thoiHanDong)
                    ? "text-destructive"
                    : "text-blue-800 dark:text-blue-200"
                )}
              >
                {isDeadlinePassed(relevantDeadline.thoiHanDong)
                  ? "Hạn đóng học phí đã qua"
                  : "Hạn đóng học phí"}
              </p>
              <p
                className={cn(
                  "text-xs mt-1",
                  isDeadlinePassed(relevantDeadline.thoiHanDong)
                    ? "text-destructive/80"
                    : "text-blue-700 dark:text-blue-300"
                )}
              >
                {relevantDeadline.hocKy && (
                  <>
                    {relevantDeadline.hocKy.tenHocKy} ({relevantDeadline.maHocKy}) - Năm học{" "}
                    {relevantDeadline.namHoc}:{" "}
                  </>
                )}
                <span className="font-medium">
                  {formatDeadlineDate(relevantDeadline.thoiHanDong)}
                </span>
                {isDeadlinePassed(relevantDeadline.thoiHanDong) && (
                  <span className="ml-2 text-destructive font-semibold">
                    (Đã quá hạn)
                  </span>
                )}
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Thanh toán học phí
            </h1>
            <p className="text-muted-foreground mt-1">
              Chọn phiếu đăng ký và nhập số tiền để thanh toán
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/thong-tin-hoc-phi")}
          >
            <FileText className="size-4 mr-2" />
            Xem thông tin học phí
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_450px] gap-6 items-start">
          {/* Left Column: Selection List */}
          <div className="space-y-4">
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl flex items-center gap-2">
                  <CreditCard className="size-5 text-primary" />
                  Chọn phiếu cần thanh toán
                </CardTitle>
                <CardDescription>
                  Danh sách các phiếu đăng ký còn dư nợ học phí
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Tìm theo mã phiếu, học kỳ hoặc năm học..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {isLoading ? (
                  <div className="py-12 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : error ? (
                  <div className="py-12 text-center space-y-3">
                    <AlertCircle className="size-10 text-destructive mx-auto" />
                    <p className="text-destructive font-medium">{error}</p>
                    <Button variant="outline" size="sm" onClick={fetchData}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredThongTin.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-muted-foreground italic">
                      {searchQuery
                        ? "Không tìm thấy thông tin phù hợp"
                        : "Bạn không có khoản học phí nào cần thanh toán"}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {filteredThongTin.map((item) => {
                      const isSelected = selectedPhieuId === item.maPhieu
                      const totalCredits = calculateTotalCredits(item)

                      return (
                        <div
                          key={item.maPhieu}
                          className={cn(
                            "group relative overflow-hidden flex flex-col p-4 rounded-xl border transition-all duration-200 cursor-pointer",
                            isSelected
                              ? "bg-primary/5 border-primary shadow-sm"
                              : "bg-card hover:bg-accent/40 border-border hover:border-primary/30"
                          )}
                          onClick={() => {
                            setSelectedPhieuId(item.maPhieu)
                            // Reset amount when switching
                            setAmountInput("")
                            setAmountError(null)
                          }}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-bold px-2 py-0.5 rounded text-primary bg-primary/10">
                                {item.maPhieu}
                              </span>
                              <Badge
                                variant="secondary"
                                className="text-[10px] uppercase"
                              >
                                {item.maHocKy}
                              </Badge>
                            </div>
                            <ChevronRight
                              className={cn(
                                "size-5 transition-transform duration-200",
                                isSelected
                                  ? "text-primary translate-x-1"
                                  : "text-muted-foreground"
                              )}
                            />
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="space-y-1">
                              <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                                Tín chỉ
                              </p>
                              <p className="text-sm font-bold">{totalCredits}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                                Đăng ký
                              </p>
                              <p className="text-sm font-bold">
                                {formatCurrency(item.SoTienDangKy)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                                Phải đóng
                              </p>
                              <p className="text-sm font-bold text-primary">
                                {formatCurrency(item.SoTienPhaiDong)}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-[10px] text-muted-foreground uppercase font-semibold">
                                Còn lại
                              </p>
                              <p className="text-sm font-bold text-destructive">
                                {formatCurrency(item.SoTienConLai)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Payment Form */}
          <div className="lg:sticky lg:top-8 space-y-4">
            <Card className="shadow-lg border-primary/20 overflow-hidden">
              <div className="bg-primary/5 border-b border-primary/10 p-5">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Banknote className="size-5 text-primary" />
                  Thông tin thanh toán
                </CardTitle>
                <CardDescription className="text-primary/70">
                  {selectedThongTin
                    ? `Mã phiếu ĐKHP: ${selectedThongTin.maPhieu}`
                    : "Chọn một phiếu để thanh toán"}
                </CardDescription>
              </div>
              <CardContent className="p-0">
                {selectedThongTin ? (
                  <div className="flex flex-col">
                    {/* Summary */}
                    <div className="p-5 border-b border-border bg-accent/20 space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">
                            Học kỳ
                          </span>
                          <p className="text-lg font-bold">
                            {selectedThongTin.maHocKy}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">
                            Năm học
                          </span>
                          <p className="text-lg font-bold">
                            {selectedThongTin.namHoc}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">
                            Số tiền phải đóng
                          </span>
                          <p className="text-lg font-bold text-primary">
                            {formatCurrency(selectedThongTin.SoTienPhaiDong)}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">
                            Số tiền còn lại
                          </span>
                          <p className="text-lg font-bold text-destructive">
                            {formatCurrency(selectedThongTin.SoTienConLai)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Payment input */}
                    <div className="p-5 space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">
                          Số tiền thanh toán
                        </label>
                        <div className="relative">
                          <Input
                            type="number"
                            placeholder="Nhập số tiền..."
                            value={amountInput}
                            onChange={handleAmountChange}
                            className={cn(
                              "pr-12",
                              amountError &&
                                "border-destructive focus-visible:ring-destructive/30"
                            )}
                            min={1}
                            max={selectedThongTin.SoTienConLai}
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                            VNĐ
                          </span>
                        </div>
                        {amountError && (
                          <p className="text-xs text-destructive flex items-center gap-1">
                            <AlertCircle className="size-3" />
                            {amountError}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Tối đa:{" "}
                          <span className="font-semibold">
                            {formatCurrency(selectedThongTin.SoTienConLai)}
                          </span>
                        </p>
                      </div>

                      {/* Quick amount buttons */}
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setAmountInput(
                              selectedThongTin.SoTienConLai.toString()
                            )
                            setAmountError(null)
                          }}
                        >
                          Toàn bộ
                        </Button>
                        {selectedThongTin.SoTienConLai >= 1000000 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setAmountInput("1000000")
                              setAmountError(null)
                            }}
                          >
                            1.000.000
                          </Button>
                        )}
                        {selectedThongTin.SoTienConLai >= 500000 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setAmountInput("500000")
                              setAmountError(null)
                            }}
                          >
                            500.000
                          </Button>
                        )}
                      </div>

                      {/* Proceed button */}
                      <Button
                        className="w-full mt-4"
                        size="lg"
                        disabled={!canProceed}
                        onClick={handleProceedToPayment}
                      >
                        <CreditCard className="size-4 mr-2" />
                        Tiếp tục thanh toán
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="py-20 text-center space-y-3">
                    <div className="bg-muted rounded-full size-12 flex items-center justify-center mx-auto opacity-40">
                      <FileText className="size-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Chọn một phiếu đăng ký để thanh toán học phí
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

