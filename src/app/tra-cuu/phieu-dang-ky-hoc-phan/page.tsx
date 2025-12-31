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
  User,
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
  hanDkhp: string | null
}

type PhieuDangKyHocPhanResponse = {
  data: PhieuDangKyHocPhan[]
  config?: SystemConfig
}

export default function TraCuuPhieuDangKyHocPhanPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // Data state
  const [phieuList, setPhieuList] = React.useState<PhieuDangKyHocPhan[]>([])
  const [, setSystemConfig] = React.useState<SystemConfig | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  
  // Selection state
  const [selectedPhieuId, setSelectedPhieuId] = React.useState<string | null>(null)
  
  // Filter state
  const [filterMaPhieu, setFilterMaPhieu] = React.useState("")
  const [filterMaHocKy, setFilterMaHocKy] = React.useState("")
  const [filterNamHoc, setFilterNamHoc] = React.useState<number | "">("")
  const [filterMaSinhVien, setFilterMaSinhVien] = React.useState("")
  
  // Dropdown data state
  const [namHocList, setNamHocList] = React.useState<number[]>([])
  const [hocKyList, setHocKyList] = React.useState<{ maHocKy: string; tenHocKy: string }[]>([])
  const [isLoadingNamHoc, setIsLoadingNamHoc] = React.useState(false)
  const [isLoadingHocKy, setIsLoadingHocKy] = React.useState(false)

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

  // Fetch NamHoc list
  const fetchNamHocList = React.useCallback(async () => {
    setIsLoadingNamHoc(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/danh-sach-nam-hoc")

      if (!response.ok) {
        return
      }

      const data = await response.json()
      setNamHocList(data.data ?? [])
    } catch {
      // Silently fail
    } finally {
      setIsLoadingNamHoc(false)
    }
  }, [])

  // Fetch HocKy list based on selected NamHoc
  const fetchHocKyList = React.useCallback(async () => {
    if (!filterNamHoc || typeof filterNamHoc !== "number") {
      setHocKyList([])
      return
    }

    setIsLoadingHocKy(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/danh-sach-hoc-ky?namHoc=${filterNamHoc}`)

      if (!response.ok) {
        setHocKyList([])
        return
      }

      const data = await response.json()
      setHocKyList(data.data ?? [])
    } catch {
      setHocKyList([])
    } finally {
      setIsLoadingHocKy(false)
    }
  }, [filterNamHoc])

  // Fetch dropdown data when authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      fetchNamHocList()
    }
  }, [isAuthenticated, fetchNamHocList])

  // Fetch HocKy when NamHoc changes
  React.useEffect(() => {
    if (isAuthenticated) {
      fetchHocKyList()
      // Clear MaHocKy when NamHoc changes
      if (filterNamHoc === "" || typeof filterNamHoc !== "number") {
        setFilterMaHocKy("")
      }
    }
  }, [isAuthenticated, filterNamHoc, fetchHocKyList])

  // Fetch data
  const fetchPhieuList = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      // Build query params
      const params = new URLSearchParams()
      if (filterMaPhieu) params.append('maPhieu', filterMaPhieu)
      if (filterMaHocKy) params.append('maHocKy', filterMaHocKy)
      if (filterNamHoc && typeof filterNamHoc === "number") params.append('namHoc', filterNamHoc.toString())
      
      const queryString = params.toString()
      const url = `/api/lay-phieu-dang-ky-hoc-phan${queryString ? `?${queryString}` : ''}`
      
      const response = await authenticatedFetch(url)
      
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
      
      // Auto-select first phieu if available and none selected, or clear selection if selected phieu is not in new data
      if (data.data.length > 0) {
        if (!selectedPhieuId || !data.data.find(p => p.maPhieu === selectedPhieuId)) {
          setSelectedPhieuId(data.data[0].maPhieu)
        }
      } else {
        setSelectedPhieuId(null)
      }
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [filterMaPhieu, filterMaHocKy, filterNamHoc, selectedPhieuId])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchPhieuList()
    }
  }, [isAuthenticated, fetchPhieuList])

  // Filtering logic (client-side for maSinhVien)
  const filteredPhieuList = React.useMemo(() => {
    let result = phieuList
    
    // Client-side filter for maSinhVien
    if (filterMaSinhVien.trim()) {
      result = result.filter(phieu => 
        phieu.maSinhVien.toLowerCase().includes(filterMaSinhVien.toLowerCase())
      )
    }
    
    return result
  }, [phieuList, filterMaSinhVien])

  const selectedPhieu = React.useMemo(() => {
    return filteredPhieuList.find(p => p.maPhieu === selectedPhieuId) || null
  }, [filteredPhieuList, selectedPhieuId])

  const calculateTotalCredits = (phieu: PhieuDangKyHocPhan) => {
    return phieu.ctPhieuDangKyHocPhan.reduce((sum, ct) => sum + ct.soTinChi, 0)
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
            Tra cứu phiếu đăng ký học phần
          </h1>
          <p className="text-muted-foreground mt-1">
            Xem và tra cứu tất cả các phiếu đăng ký học phần trong hệ thống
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
                  Tất cả các phiếu đăng ký học phần trong hệ thống
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Filter Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Năm học</label>
                    {isLoadingNamHoc ? (
                      <div className="flex items-center gap-2 h-9">
                        <Loader2 className="size-4 animate-spin text-primary/60" />
                        <span className="text-sm text-muted-foreground">Đang tải...</span>
                      </div>
                    ) : (
                      <select
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring border-primary/20 focus-visible:ring-primary/30"
                        value={filterNamHoc === "" ? "" : filterNamHoc}
                        onChange={(e) => {
                          const value = e.target.value === "" ? "" : parseInt(e.target.value, 10)
                          setFilterNamHoc(value)
                          setFilterMaHocKy("") // Clear MaHocKy when NamHoc changes
                        }}
                      >
                        <option value="">-- Tất cả năm học --</option>
                        {namHocList.map((namHoc) => (
                          <option key={namHoc} value={namHoc}>
                            {namHoc}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">Mã học kỳ</label>
                    {isLoadingHocKy ? (
                      <div className="flex items-center gap-2 h-9">
                        <Loader2 className="size-4 animate-spin text-primary/60" />
                        <span className="text-sm text-muted-foreground">Đang tải...</span>
                      </div>
                    ) : (
                      <select
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring border-primary/20 focus-visible:ring-primary/30 disabled:opacity-50 disabled:cursor-not-allowed"
                        value={filterMaHocKy}
                        onChange={(e) => setFilterMaHocKy(e.target.value)}
                        disabled={!filterNamHoc || typeof filterNamHoc !== "number"}
                      >
                        <option value="">-- Tất cả học kỳ --</option>
                        {hocKyList.map((hocKy) => (
                          <option key={hocKy.maHocKy} value={hocKy.maHocKy}>
                            {hocKy.maHocKy} - {hocKy.tenHocKy}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Mã phiếu..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterMaPhieu}
                      onChange={(e) => setFilterMaPhieu(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Mã sinh viên..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterMaSinhVien}
                      onChange={(e) => setFilterMaSinhVien(e.target.value)}
                    />
                  </div>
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
                      {filterMaPhieu || filterMaHocKy || (filterNamHoc !== "" && typeof filterNamHoc === "number") || filterMaSinhVien 
                        ? "Không tìm thấy phiếu đăng ký nào phù hợp" 
                        : "Chưa có phiếu đăng ký học phần nào"}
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
                                <User className="size-3" /> {phieu.maSinhVien}
                              </span>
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
                    <div className="p-5 border-b border-border bg-accent/20 space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">Mã sinh viên</span>
                          <p className="text-sm font-bold font-mono">{selectedPhieu.maSinhVien}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">Học kỳ - Năm học</span>
                          <p className="text-sm font-bold">{selectedPhieu.maHocKy} - {selectedPhieu.namHoc}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">Ngày lập</span>
                          <p className="text-sm font-bold">{formatDate(selectedPhieu.ngayLap)}</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground">Tổng số tín chỉ</span>
                          <p className="text-sm font-bold text-primary">{calculateTotalCredits(selectedPhieu)}</p>
                        </div>
                      </div>
                    </div>

                    <div className="max-h-[400px] overflow-y-auto p-5 space-y-3">
                      <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3">
                        Danh sách môn học
                      </h4>
                      {selectedPhieu.ctPhieuDangKyHocPhan.map((ct) => (
                        <div 
                          key={ct.maMonHoc} 
                          className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-accent/30 border-border"
                        >
                          <div className="min-w-0 flex-1">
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
                      ))}
                    </div>

                    <div className="bg-muted/30 border-t border-border p-5 space-y-2">
                      <div className="flex justify-between items-end">
                        <span className="text-sm font-medium text-muted-foreground">Tổng số môn học:</span>
                        <span className="text-lg font-bold text-foreground">{selectedPhieu.ctPhieuDangKyHocPhan.length}</span>
                      </div>
                      <div className="flex justify-between items-end">
                        <span className="text-sm font-medium text-muted-foreground">Tổng số tín chỉ:</span>
                        <span className="text-2xl font-bold text-primary">{calculateTotalCredits(selectedPhieu)}</span>
                      </div>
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
          </div>
        </div>
      </div>
    </div>
  )
}

