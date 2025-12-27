"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  BookOpen, 
  Trash2, 
  Plus, 
  CheckCircle2, 
  Loader2, 
  AlertCircle,
  Info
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

// Types based on API responses
type MonHoc = {
  maMonHoc: string
  tenMonHoc: string
  soTiet: number
  maLoaiMonHoc: string
}

type MonHocMo = {
  maHocKy: string
  namHoc: number
  maMonHoc: string
  monHoc: MonHoc
}

type MonHocMoResponse = {
  maHocKy: string
  namHoc: number
  courses: MonHocMo[]
  config: Record<string, number>
  ngayBatDauDKHP: string | null
  ngayKetThucDKHP: string | null
}

type PhieuDangKyHocPhan = {
  maPhieu: string
  ngayLap: string | null
  maHocKy: string
  namHoc: number
  maSinhVien: string
  ctPhieuDangKyHocPhan: Array<{
    maMonHoc: string
    soTinChi: number
  }>
}

type PhieuDangKyHocPhanResponse = {
  data: PhieuDangKyHocPhan[]
}

export default function DangKyHocPhanPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // Data state
  const [availableCourses, setAvailableCourses] = React.useState<MonHocMo[]>([])
  const [config, setConfig] = React.useState<Record<string, number>>({})
  const [maHocKy, setMaHocKy] = React.useState("")
  const [namHoc, setNamHoc] = React.useState<number | null>(null)
  const [ngayBatDauDKHP, setNgayBatDauDKHP] = React.useState<string | null>(null)
  const [ngayKetThucDKHP, setNgayKetThucDKHP] = React.useState<string | null>(null)
  
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  // Search & Selection state
  const [searchQuery, setSearchQuery] = React.useState("")
  const [selectedCourseIds, setSelectedCourseIds] = React.useState<string[]>([])
  const [isRegistering, setIsRegistering] = React.useState(false)
  
  // Registered courses state
  const [registeredCourseIds, setRegisteredCourseIds] = React.useState<Set<string>>(new Set())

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

  // Fetch courses
  const fetchCourses = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/mon-hoc-mo")
      
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách môn học")
        return
      }

      const data: MonHocMoResponse = await response.json()
      setAvailableCourses(data.courses)
      setConfig(data.config)
      setMaHocKy(data.maHocKy)
      setNamHoc(data.namHoc)
      setNgayBatDauDKHP(data.ngayBatDauDKHP)
      setNgayKetThucDKHP(data.ngayKetThucDKHP)
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Fetch registered courses
  const fetchRegisteredCourses = React.useCallback(async () => {
    if (!maHocKy || !namHoc) return
    
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/lay-phieu-dang-ky-hoc-phan?maHocKy=${encodeURIComponent(maHocKy)}&namHoc=${namHoc}`)
      
      if (!response.ok) {
        // Silently fail - registered courses just won't be grayed out
        return
      }

      const data: PhieuDangKyHocPhanResponse = await response.json()
      
      // Extract all registered course IDs from all phiếu
      const registeredIds = new Set<string>()
      data.data.forEach(phieu => {
        phieu.ctPhieuDangKyHocPhan.forEach(ct => {
          registeredIds.add(ct.maMonHoc)
        })
      })
      
      setRegisteredCourseIds(registeredIds)
    } catch {
      // Silently fail
    }
  }, [maHocKy, namHoc])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchCourses()
    }
  }, [isAuthenticated, fetchCourses])

  React.useEffect(() => {
    if (isAuthenticated && maHocKy && namHoc) {
      fetchRegisteredCourses()
    }
  }, [isAuthenticated, maHocKy, namHoc, fetchRegisteredCourses])

  // Check if registration is allowed based on registration period
  const isRegistrationAllowed = React.useMemo(() => {
    // If no dates set, allow registration (backward compatible)
    if (!ngayBatDauDKHP && !ngayKetThucDKHP) return true
    
    const now = new Date()
    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    
    // Check start date
    if (ngayBatDauDKHP) {
      const startDate = new Date(ngayBatDauDKHP)
      const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
      if (todayDate < startDateOnly) return false
    }
    
    // Check end date
    if (ngayKetThucDKHP) {
      const endDate = new Date(ngayKetThucDKHP)
      const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
      if (todayDate > endDateOnly) return false
    }
    
    return true
  }, [ngayBatDauDKHP, ngayKetThucDKHP])

  // Search logic
  const filteredCourses = React.useMemo(() => {
    if (!searchQuery.trim()) return availableCourses

    // Split query by , | ; and trim
    const searchTerms = searchQuery
      .split(/[,|;]/)
      .map(term => term.trim().toLowerCase())
      .filter(term => term.length > 0)

    if (searchTerms.length === 0) return availableCourses

    return availableCourses.filter(course => 
      searchTerms.some(term => course.maMonHoc.toLowerCase().includes(term))
    )
  }, [availableCourses, searchQuery])

  // Selection logic
  const toggleCourse = (maMonHoc: string) => {
    // Don't allow selection if registration is not allowed or course is already registered
    if (!isRegistrationAllowed || registeredCourseIds.has(maMonHoc)) return
    
    setSelectedCourseIds(prev => 
      prev.includes(maMonHoc) 
        ? prev.filter(id => id !== maMonHoc)
        : [...prev, maMonHoc]
    )
  }

  const selectedCourses = React.useMemo(() => {
    return availableCourses.filter(c => selectedCourseIds.includes(c.maMonHoc))
  }, [availableCourses, selectedCourseIds])

  // Credit calculation
  const calculateCredits = React.useCallback((course: MonHoc) => {
    const soTietMotTinChi = config[course.maLoaiMonHoc]
    if (!soTietMotTinChi) return 0
    return Math.floor(course.soTiet / soTietMotTinChi)
  }, [config])

  const totalCredits = React.useMemo(() => {
    return selectedCourses.reduce((sum, c) => sum + calculateCredits(c.monHoc), 0)
  }, [selectedCourses, calculateCredits])

  // Registration handler
  const handleRegister = async () => {
    if (selectedCourseIds.length === 0) return
    
    setIsRegistering(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/dang-ky-hoc-phan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maHocKy,
          namHoc,
          danhSachMaMonHoc: selectedCourseIds
        })
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        toast.error(data?.message ?? "Đăng ký học phần thất bại")
        return
      }

      toast.success("Đăng ký học phần thành công!")
      setSelectedCourseIds([])
      // Refresh registered courses to update the UI
      await fetchRegisteredCourses()
    } catch {
      toast.error("Lỗi kết nối khi đăng ký")
    } finally {
      setIsRegistering(false)
    }
  }

  if (isAuthChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    )
  }

  if (!isAuthenticated) return null

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Đăng ký học phần
          </h1>
          <p className="text-muted-foreground mt-1">
            Học kỳ: <span className="font-semibold text-primary">{maHocKy}</span> — Năm học: <span className="font-semibold text-primary">{namHoc}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
          {/* Left Column: Available Courses */}
          <div className="space-y-4">
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl flex items-center gap-2">
                  <BookOpen className="size-5 text-primary" />
                  Môn học có sẵn
                </CardTitle>
                <CardDescription>
                  Tìm kiếm và chọn các môn học bạn muốn đăng ký
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Tìm mã môn học (ví dụ: CS101, IT102 hoặc CS101;IT102)"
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
                    <Button variant="outline" size="sm" onClick={fetchCourses}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredCourses.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-muted-foreground italic">
                      {searchQuery ? "Không tìm thấy môn học phù hợp" : "Không có môn học nào được mở"}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {filteredCourses.map((course) => {
                      const isSelected = selectedCourseIds.includes(course.maMonHoc)
                      const isRegistered = registeredCourseIds.has(course.maMonHoc)
                      const credits = calculateCredits(course.monHoc)
                      
                      return (
                        <div 
                          key={course.maMonHoc}
                          className={`
                            group flex items-center justify-between p-4 rounded-xl border transition-all duration-200
                            ${isRegistered
                              ? "bg-muted/50 border-muted opacity-60 cursor-not-allowed"
                              : isSelected 
                              ? "bg-primary/5 border-primary shadow-sm" 
                              : "bg-card hover:bg-accent/40 border-border hover:border-primary/30"
                            }
                          `}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`font-mono text-sm font-bold px-2 py-0.5 rounded ${
                                isRegistered 
                                  ? "text-muted-foreground bg-muted" 
                                  : "text-primary bg-primary/10"
                              }`}>
                                {course.maMonHoc}
                              </span>
                              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                                {course.monHoc.maLoaiMonHoc}
                              </span>
                              {isRegistered && (
                                <Badge variant="secondary" className="text-xs">
                                  Đã đăng ký
                                </Badge>
                              )}
                            </div>
                            <h3 className={`font-semibold truncate transition-colors ${
                              isRegistered 
                                ? "text-muted-foreground" 
                                : "text-foreground group-hover:text-primary"
                            }`}>
                              {course.monHoc.tenMonHoc}
                            </h3>
                            <div className="flex gap-4 mt-1">
                              <span className={`text-xs flex items-center gap-1 ${
                                isRegistered ? "text-muted-foreground" : "text-muted-foreground"
                              }`}>
                                <Info className="size-3" /> {course.monHoc.soTiet} tiết
                              </span>
                              <span className={`text-xs flex items-center gap-1 font-medium ${
                                isRegistered ? "text-muted-foreground" : "text-muted-foreground"
                              }`}>
                                {credits} tín chỉ
                              </span>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant={isSelected ? "secondary" : isRegistered ? "ghost" : "default"}
                            className="ml-4 shrink-0"
                            onClick={() => toggleCourse(course.maMonHoc)}
                            disabled={isRegistered || !isRegistrationAllowed}
                          >
                            {isRegistered ? (
                              <><CheckCircle2 className="size-4 mr-1.5" /> Đã đăng ký</>
                            ) : isSelected ? (
                              <><CheckCircle2 className="size-4 mr-1.5" /> Đã chọn</>
                            ) : (
                              <><Plus className="size-4 mr-1.5" /> Chọn</>
                            )}
                          </Button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Selected Courses Card */}
          <div className="lg:sticky lg:top-8">
            <Card className="shadow-lg border-primary/20 overflow-hidden">
              <div className="bg-primary/5 border-b border-primary/10 p-5">
                <CardTitle className="text-xl">Môn học đã chọn</CardTitle>
                <CardDescription className="text-primary/70">
                  {selectedCourseIds.length} môn học đang chờ đăng ký
                </CardDescription>
              </div>
              <CardContent className="p-0">
                <div className="max-h-[400px] overflow-y-auto p-5 space-y-3">
                  {selectedCourseIds.length === 0 ? (
                    <div className="py-8 text-center space-y-2">
                      <div className="bg-muted rounded-full size-12 flex items-center justify-center mx-auto opacity-40">
                        <BookOpen className="size-6 text-muted-foreground" />
                      </div>
                      <p className="text-sm text-muted-foreground">Chưa có môn học nào được chọn</p>
                    </div>
                  ) : (
                    selectedCourses.map((course) => (
                      <div key={course.maMonHoc} className="flex items-center justify-between gap-3 p-3 bg-accent/30 rounded-lg border border-border group">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-primary font-mono mb-0.5">{course.maMonHoc}</p>
                          <p className="text-sm font-medium text-foreground truncate">{course.monHoc.tenMonHoc}</p>
                          <p className="text-[10px] text-muted-foreground uppercase">{calculateCredits(course.monHoc)} tín chỉ</p>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon-sm" 
                          className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                          onClick={() => toggleCourse(course.maMonHoc)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    ))
                  )}
                </div>

                <div className="bg-muted/30 border-t border-border p-5 space-y-4">
                  <div className="flex justify-between items-end">
                    <span className="text-sm font-medium text-muted-foreground">Tổng số tín chỉ:</span>
                    <span className="text-2xl font-bold text-primary">{totalCredits}</span>
                  </div>

                  <Button 
                    className="w-full h-11 text-base font-bold shadow-md shadow-primary/20" 
                    disabled={selectedCourseIds.length === 0 || isRegistering || !isRegistrationAllowed}
                    onClick={handleRegister}
                  >
                    {isRegistering ? (
                      <>
                        <Loader2 className="size-5 animate-spin mr-2" />
                        Đang đăng ký...
                      </>
                    ) : (
                      "Xác nhận đăng ký"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {!isRegistrationAllowed && (
              <div className="mt-4 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex gap-3 items-start">
                <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
                <div className="text-xs text-muted-foreground leading-relaxed">
                  {(() => {
                    const now = new Date()
                    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
                    
                    if (ngayBatDauDKHP) {
                      const startDate = new Date(ngayBatDauDKHP)
                      const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
                      if (todayDate < startDateOnly) {
                        return `Chưa đến thời gian đăng ký học phần. Thời gian đăng ký bắt đầu từ ${startDateOnly.toLocaleDateString('vi-VN')}.`
                      }
                    }
                    
                    if (ngayKetThucDKHP) {
                      const endDate = new Date(ngayKetThucDKHP)
                      const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
                      if (todayDate > endDateOnly) {
                        return `Đã quá hạn đăng ký học phần. Thời gian đăng ký đã kết thúc vào ${endDateOnly.toLocaleDateString('vi-VN')}. Để thay đổi học phần, vui lòng liên hệ phòng đào tạo.`
                      }
                    }
                    
                    return "Không thể đăng ký học phần vào lúc này."
                  })()}
                </div>
              </div>
            )}
            {isRegistrationAllowed && (ngayBatDauDKHP || ngayKetThucDKHP) && (
              <div className="mt-4 p-4 rounded-xl bg-primary/5 border border-primary/10 flex gap-3 items-start">
                <Info className="size-5 text-primary shrink-0 mt-0.5" />
                <div className="text-xs text-muted-foreground leading-relaxed">
                  {(() => {
                    const periodInfo: string[] = []
                    if (ngayBatDauDKHP) {
                      const startDate = new Date(ngayBatDauDKHP)
                      periodInfo.push(`Bắt đầu: ${startDate.toLocaleDateString('vi-VN')}`)
                    }
                    if (ngayKetThucDKHP) {
                      const endDate = new Date(ngayKetThucDKHP)
                      periodInfo.push(`Kết thúc: ${endDate.toLocaleDateString('vi-VN')}`)
                    }
                    return `Thời gian đăng ký học phần: ${periodInfo.join(' - ')}`
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

