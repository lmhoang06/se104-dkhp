"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  Search, 
  FileText, 
  Loader2, 
  AlertCircle,
  Calendar,
  BookOpen,
  ChevronRight,
  Info,
  Trash2,
  CheckSquare,
  Square
} from "lucide-react"

import {
  setRouter,
  getClientAuthService,
  getAuthenticatedFetch,
} from "@/lib/auth/client"
import { toast } from "sonner"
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

// Types based on API responses
type CTPhieuDangKyHocPhan = {
  maMonHoc: string
  soTinChi: number
  monHoc?: {
    tenMonHoc: string
  }
}

type PhieuDangKyHocPhan = {
  maPhieu: string
  ngayLap: string | null
  maHocKy: string
  namHoc: number
  maSinhVien: string
  ctPhieuDangKyHocPhan: CTPhieuDangKyHocPhan[]
}

type SystemConfig = {
  maHocKy: string | null
  namHoc: number | null
  ngayBatDauDKHP: string | null
  ngayKetThucDKHP: string | null
}

type PhieuDangKyHocPhanResponse = {
  data: PhieuDangKyHocPhan[]
  config?: SystemConfig
}

export default function KetQuaDangKyHocPhanPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // Data state
  const [phieuList, setPhieuList] = React.useState<PhieuDangKyHocPhan[]>([])
  const [systemConfig, setSystemConfig] = React.useState<SystemConfig | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [isCancelling, setIsCancelling] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  
  // Selection state
  const [selectedPhieuId, setSelectedPhieuId] = React.useState<string | null>(null)
  const [selectedCourseIds, setSelectedCourseIds] = React.useState<string[]>([])
  
  // Search state
  const [searchQuery, setSearchQuery] = React.useState("")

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

  // Fetch data
  const fetchPhieuList = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/lay-phieu-dang-ky-hoc-phan")
      
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách phiếu đăng ký")
        return
      }

      const data: PhieuDangKyHocPhanResponse = await response.json()
      setPhieuList(data.data)
      if (data.config) {
        setSystemConfig(data.config)
      }
      
      // Auto-select first phieu if available
      if (data.data.length > 0 && !selectedPhieuId) {
        setSelectedPhieuId(data.data[0].maPhieu)
      }
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [selectedPhieuId])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchPhieuList()
    }
  }, [isAuthenticated, fetchPhieuList])

  // Reset selected courses when selected phieu changes
  React.useEffect(() => {
    setSelectedCourseIds([])
  }, [selectedPhieuId])

  // Filtering logic
  const filteredPhieuList = React.useMemo(() => {
    return phieuList.filter(phieu => 
      phieu.maPhieu.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phieu.maHocKy.toLowerCase().includes(searchQuery.toLowerCase()) ||
      phieu.namHoc.toString().includes(searchQuery)
    )
  }, [phieuList, searchQuery])

  const selectedPhieu = React.useMemo(() => {
    return phieuList.find(p => p.maPhieu === selectedPhieuId) || null
  }, [phieuList, selectedPhieuId])

  const isCancellable = React.useMemo(() => {
    if (!selectedPhieu || !systemConfig) return false
    
    const isRightPeriod = 
      selectedPhieu.maHocKy === systemConfig.maHocKy && 
      selectedPhieu.namHoc === systemConfig.namHoc
    
    if (!isRightPeriod) return false

    // If no dates set, allow cancellation (backward compatible)
    if (!systemConfig.ngayBatDauDKHP && !systemConfig.ngayKetThucDKHP) return true

    const now = new Date()
    const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    
    // Check start date
    if (systemConfig.ngayBatDauDKHP) {
      const startDate = new Date(systemConfig.ngayBatDauDKHP)
      const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
      if (todayDate < startDateOnly) return false
    }
    
    // Check end date
    if (systemConfig.ngayKetThucDKHP) {
      const endDate = new Date(systemConfig.ngayKetThucDKHP)
      const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
      if (todayDate > endDateOnly) return false
    }
    
    return true
  }, [selectedPhieu, systemConfig])

  const calculateTotalCredits = (phieu: PhieuDangKyHocPhan) => {
    return phieu.ctPhieuDangKyHocPhan.reduce((sum, ct) => sum + ct.soTinChi, 0)
  }

  const toggleCourseSelection = (maMonHoc: string) => {
    setSelectedCourseIds(prev => 
      prev.includes(maMonHoc) 
        ? prev.filter(id => id !== maMonHoc) 
        : [...prev, maMonHoc]
    )
  }

  const handleCancelCourses = async () => {
    if (!selectedPhieu || selectedCourseIds.length === 0) return

    const confirmCancel = window.confirm(
      `Bạn có chắc chắn muốn hủy đăng ký ${selectedCourseIds.length} học phần đã chọn?`
    )

    if (!confirmCancel) return

    setIsCancelling(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/huy-hoc-phan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          maPhieu: selectedPhieu.maPhieu,
          danhSachMaMonHoc: selectedCourseIds
        })
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        toast.error(data?.message ?? "Hủy đăng ký học phần thất bại")
        return
      }

      toast.success("Hủy đăng ký học phần thành công")
      setSelectedCourseIds([])
      fetchPhieuList()
    } catch {
      toast.error("Lỗi kết nối khi thực hiện hủy đăng ký")
    } finally {
      setIsCancelling(false)
    }
  }

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "Chưa xác định"
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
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
            Kết quả đăng ký học phần
          </h1>
          <p className="text-muted-foreground mt-1">
            Xem lịch sử và chi tiết các phiếu đăng ký học phần của bạn
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 items-start">
          {/* Left Column: Registration Forms List */}
          <div className="space-y-4">
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3">
                <CardTitle className="text-xl flex items-center gap-2">
                  <FileText className="size-5 text-primary" />
                  Danh sách phiếu đăng ký
                </CardTitle>
                <CardDescription>
                  Các phiếu đăng ký học phần đã lập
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
                    <Button variant="outline" size="sm" onClick={fetchPhieuList}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredPhieuList.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-muted-foreground italic">
                      {searchQuery ? "Không tìm thấy phiếu đăng ký nào phù hợp" : "Bạn chưa có phiếu đăng ký học phần nào"}
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {filteredPhieuList.map((phieu) => {
                      const isSelected = selectedPhieuId === phieu.maPhieu
                      const totalCredits = calculateTotalCredits(phieu)
                      
                      return (
                        <div 
                          key={phieu.maPhieu}
                          className={cn(
                            "group flex items-center justify-between p-4 rounded-xl border transition-all duration-200 cursor-pointer",
                            isSelected 
                              ? "bg-primary/5 border-primary shadow-sm" 
                              : "bg-card hover:bg-accent/40 border-border hover:border-primary/30"
                          )}
                          onClick={() => setSelectedPhieuId(phieu.maPhieu)}
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-sm font-bold px-2 py-0.5 rounded text-primary bg-primary/10">
                                {phieu.maPhieu}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {phieu.maHocKy} - {phieu.namHoc}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-4 mt-2">
                              <span className="text-xs flex items-center gap-1 text-muted-foreground">
                                <Calendar className="size-3" /> {formatDate(phieu.ngayLap)}
                              </span>
                              <span className="text-xs flex items-center gap-1 font-medium text-foreground">
                                <BookOpen className="size-3" /> {totalCredits} tín chỉ
                              </span>
                            </div>
                          </div>
                          <ChevronRight className={cn(
                            "size-5 transition-transform duration-200",
                            isSelected ? "text-primary translate-x-1" : "text-muted-foreground"
                          )} />
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Details Card */}
          <div className="lg:sticky lg:top-8">
            <Card className="shadow-lg border-primary/20 overflow-hidden">
              <div className="bg-primary/5 border-b border-primary/10 p-5">
                <CardTitle className="text-xl">Chi tiết phiếu đăng ký</CardTitle>
                <CardDescription className="text-primary/70">
                  {selectedPhieu ? `Mã phiếu: ${selectedPhieu.maPhieu}` : "Chọn một phiếu để xem chi tiết"}
                </CardDescription>
              </div>
              <CardContent className="p-0">
                {selectedPhieu ? (
                  <>
                    <div className="max-h-[400px] overflow-y-auto p-5 space-y-3">
                      {selectedPhieu.ctPhieuDangKyHocPhan.map((ct) => {
                        const isSelected = selectedCourseIds.includes(ct.maMonHoc)
                        return (
                          <div 
                            key={ct.maMonHoc} 
                            className={cn(
                              "flex items-center justify-between gap-3 p-3 rounded-lg border transition-colors",
                              isCancellable && "cursor-pointer",
                              isSelected ? "bg-primary/10 border-primary" : "bg-accent/30 border-border"
                            )}
                            onClick={() => isCancellable && toggleCourseSelection(ct.maMonHoc)}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {isCancellable && (
                                <div className="shrink-0 text-primary">
                                  {isSelected ? <CheckSquare className="size-5" /> : <Square className="size-5" />}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-sm font-semibold truncate">
                                  {ct.monHoc?.tenMonHoc || "Đang tải tên môn học..."}
                                </p>
                                <div className="flex items-center gap-2 mt-0.5">
                                  <span className="text-[10px] font-bold text-primary font-mono uppercase bg-primary/5 px-1 rounded">
                                    {ct.maMonHoc}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground uppercase">{ct.soTinChi} tín chỉ</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>

                    <div className="bg-muted/30 border-t border-border p-5 space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between items-end">
                          <span className="text-sm font-medium text-muted-foreground">Tổng số môn học:</span>
                          <span className="text-lg font-bold text-foreground">{selectedPhieu.ctPhieuDangKyHocPhan.length}</span>
                        </div>
                        <div className="flex justify-between items-end">
                          <span className="text-sm font-medium text-muted-foreground">Tổng số tín chỉ:</span>
                          <span className="text-2xl font-bold text-primary">{calculateTotalCredits(selectedPhieu)}</span>
                        </div>
                      </div>

                      {isCancellable && (
                        <div className="pt-2">
                          <Button 
                            variant="destructive" 
                            className="w-full gap-2 font-bold shadow-sm"
                            disabled={selectedCourseIds.length === 0 || isCancelling}
                            onClick={handleCancelCourses}
                          >
                            {isCancelling ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <Trash2 className="size-4" />
                            )}
                            Hủy đăng ký ({selectedCourseIds.length})
                          </Button>
                          <p className="text-[10px] text-center text-muted-foreground mt-2 italic">
                            Chọn môn học phía trên để thực hiện hủy
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-20 text-center space-y-2">
                    <div className="bg-muted rounded-full size-12 flex items-center justify-center mx-auto opacity-40">
                      <FileText className="size-6 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-muted-foreground">Chưa có phiếu nào được chọn</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {selectedPhieu && (
              <>
                {isCancellable ? (
                  <div className="mt-4 p-4 rounded-xl bg-primary/5 border border-primary/10 flex gap-3 items-start">
                    <Info className="size-5 text-primary shrink-0 mt-0.5" />
                    <div className="text-xs text-muted-foreground leading-relaxed">
                      {(() => {
                        if (systemConfig && (systemConfig.ngayBatDauDKHP || systemConfig.ngayKetThucDKHP)) {
                          const periodInfo: string[] = []
                          if (systemConfig.ngayBatDauDKHP) {
                            const startDate = new Date(systemConfig.ngayBatDauDKHP)
                            periodInfo.push(`Bắt đầu: ${startDate.toLocaleDateString('vi-VN')}`)
                          }
                          if (systemConfig.ngayKetThucDKHP) {
                            const endDate = new Date(systemConfig.ngayKetThucDKHP)
                            periodInfo.push(`Kết thúc: ${endDate.toLocaleDateString('vi-VN')}`)
                          }
                          return `Bạn đang trong thời gian cho phép thay đổi học phần (${periodInfo.join(' - ')}). Có thể chọn học phần và nhấn Hủy đăng ký để thực hiện.`
                        }
                        return "Bạn đang trong thời gian cho phép thay đổi học phần. Có thể chọn học phần và nhấn Hủy đăng ký để thực hiện."
                      })()}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 p-4 rounded-xl bg-destructive/10 border border-destructive/20 flex gap-3 items-start">
                    <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
                    <div className="text-xs text-muted-foreground leading-relaxed">
                      {(() => {
                        if (!systemConfig) {
                          return "Phiếu đăng ký này không thuộc học kỳ hiện tại. Để thay đổi học phần, vui lòng liên hệ phòng đào tạo."
                        }
                        
                        const isRightPeriod = 
                          selectedPhieu.maHocKy === systemConfig.maHocKy && 
                          selectedPhieu.namHoc === systemConfig.namHoc
                        
                        if (!isRightPeriod) {
                          return "Phiếu đăng ký này không thuộc học kỳ hiện tại. Để thay đổi học phần, vui lòng liên hệ phòng đào tạo."
                        }
                        
                        const now = new Date()
                        const todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())
                        
                        if (systemConfig.ngayBatDauDKHP) {
                          const startDate = new Date(systemConfig.ngayBatDauDKHP)
                          const startDateOnly = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())
                          if (todayDate < startDateOnly) {
                            return `Chưa đến thời gian điều chỉnh học phần. Thời gian điều chỉnh bắt đầu từ ${startDateOnly.toLocaleDateString('vi-VN')}.`
                          }
                        }
                        
                        if (systemConfig.ngayKetThucDKHP) {
                          const endDate = new Date(systemConfig.ngayKetThucDKHP)
                          const endDateOnly = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate())
                          if (todayDate > endDateOnly) {
                            return `Đã quá hạn điều chỉnh học phần. Thời gian điều chỉnh đã kết thúc vào ${endDateOnly.toLocaleDateString('vi-VN')}. Để thay đổi học phần, vui lòng liên hệ phòng đào tạo.`
                          }
                        }
                        
                        return "Không thể điều chỉnh học phần vào lúc này. Để thay đổi học phần, vui lòng liên hệ phòng đào tạo."
                      })()}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

