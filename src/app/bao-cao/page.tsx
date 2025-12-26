"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  FileText,
  Plus,
  Loader2, 
  AlertCircle,
  ChevronUp,
  ChevronDown,
  X,
  Eye,
  Calendar,
  BookOpen,
  Receipt,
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
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

// Types
type SubPageType = "dang-ky-hoc-phan" | "thu-hoc-phi"

type BaoCaoDangKyHocPhan = {
  maBaoCao: string
  maHocKy: string
  namHoc: number
}

type BaoCaoThuHocPhi = {
  maBaoCao: string
  maHocKy: string
  namHoc: number
}

type ChiTietBaoCaoDangKyHocPhan = {
  maMonHoc: string
  tenMonHoc: string
  soLuongDangKy: number
}

type ChiTietBaoCaoThuHocPhi = {
  maSinhVien: string
  soTienDangKy: number
  soTienPhaiDong: number
  soTienConLai: number
}

type SortFieldDangKy = "maMonHoc" | "tenMonHoc" | "soLuongDangKy"
type SortFieldThuHocPhi = "maSinhVien" | "soTienDangKy" | "soTienPhaiDong" | "soTienConLai"
type SortOrder = "asc" | "desc"

type CreateReportForm = {
  maHocKy: string
  namHoc: number | ""
}

export default function BaoCaoPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // Subpage state
  const [activeSubPage, setActiveSubPage] = React.useState<SubPageType>("dang-ky-hoc-phan")

  // Dropdown data state (shared for both subpages)
  const [namHocList, setNamHocList] = React.useState<number[]>([])
  const [dangKyHocKyList, setDangKyHocKyList] = React.useState<{ maHocKy: string; tenHocKy: string }[]>([])
  const [thuHocPhiHocKyList, setThuHocPhiHocKyList] = React.useState<{ maHocKy: string; tenHocKy: string }[]>([])
  const [isLoadingNamHoc, setIsLoadingNamHoc] = React.useState(false)
  const [isLoadingDangKyHocKy, setIsLoadingDangKyHocKy] = React.useState(false)
  const [isLoadingThuHocPhiHocKy, setIsLoadingThuHocPhiHocKy] = React.useState(false)

  // DangKyHocPhan state
  const [dangKyHocPhanReports, setDangKyHocPhanReports] = React.useState<BaoCaoDangKyHocPhan[]>([])
  const [selectedDangKyReport, setSelectedDangKyReport] = React.useState<string | null>(null)
  const [dangKyReportDetails, setDangKyReportDetails] = React.useState<ChiTietBaoCaoDangKyHocPhan[]>([])
  const [isLoadingDangKyReports, setIsLoadingDangKyReports] = React.useState(true)
  const [isLoadingDangKyDetails, setIsLoadingDangKyDetails] = React.useState(false)
  const [dangKyError, setDangKyError] = React.useState<string | null>(null)
  const [dangKySortField, setDangKySortField] = React.useState<SortFieldDangKy>("maMonHoc")
  const [dangKySortOrder, setDangKySortOrder] = React.useState<SortOrder>("asc")
  const [dangKyFilterMaMonHoc, setDangKyFilterMaMonHoc] = React.useState("")
  const [dangKyFilterTenMonHoc, setDangKyFilterTenMonHoc] = React.useState("")
  const [isCreatingDangKyReport, setIsCreatingDangKyReport] = React.useState(false)
  const [dangKyCreateForm, setDangKyCreateForm] = React.useState<CreateReportForm>({
    maHocKy: "",
    namHoc: "",
  })

  // ThuHocPhi state
  const [thuHocPhiReports, setThuHocPhiReports] = React.useState<BaoCaoThuHocPhi[]>([])
  const [selectedThuHocPhiReport, setSelectedThuHocPhiReport] = React.useState<string | null>(null)
  const [thuHocPhiReportDetails, setThuHocPhiReportDetails] = React.useState<ChiTietBaoCaoThuHocPhi[]>([])
  const [thuHocPhiTotals, setThuHocPhiTotals] = React.useState<{
    tongSoTienDangKy: number
    tongSoTienPhaiDong: number
    tongSoTienConLai: number
  } | null>(null)
  const [isLoadingThuHocPhiReports, setIsLoadingThuHocPhiReports] = React.useState(true)
  const [isLoadingThuHocPhiDetails, setIsLoadingThuHocPhiDetails] = React.useState(false)
  const [thuHocPhiError, setThuHocPhiError] = React.useState<string | null>(null)
  const [thuHocPhiSortField, setThuHocPhiSortField] = React.useState<SortFieldThuHocPhi>("maSinhVien")
  const [thuHocPhiSortOrder, setThuHocPhiSortOrder] = React.useState<SortOrder>("asc")
  const [thuHocPhiFilterMaSinhVien, setThuHocPhiFilterMaSinhVien] = React.useState("")
  const [isCreatingThuHocPhiReport, setIsCreatingThuHocPhiReport] = React.useState(false)
  const [thuHocPhiCreateForm, setThuHocPhiCreateForm] = React.useState<CreateReportForm>({
    maHocKy: "",
    namHoc: "",
  })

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

  // Fetch HocKy list for DangKyHocPhan
  const fetchDangKyHocKyList = React.useCallback(async (namHoc: number) => {
    if (!namHoc) {
      setDangKyHocKyList([])
      return
    }

    setIsLoadingDangKyHocKy(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/danh-sach-hoc-ky?namHoc=${namHoc}`)

      if (!response.ok) {
        setDangKyHocKyList([])
        return
      }

      const data = await response.json()
      setDangKyHocKyList(data.data ?? [])
    } catch {
      setDangKyHocKyList([])
    } finally {
      setIsLoadingDangKyHocKy(false)
    }
  }, [])

  // Fetch HocKy list for ThuHocPhi
  const fetchThuHocPhiHocKyList = React.useCallback(async (namHoc: number) => {
    if (!namHoc) {
      setThuHocPhiHocKyList([])
      return
    }

    setIsLoadingThuHocPhiHocKy(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/danh-sach-hoc-ky?namHoc=${namHoc}`)

      if (!response.ok) {
        setThuHocPhiHocKyList([])
        return
      }

      const data = await response.json()
      setThuHocPhiHocKyList(data.data ?? [])
    } catch {
      setThuHocPhiHocKyList([])
    } finally {
      setIsLoadingThuHocPhiHocKy(false)
    }
  }, [])

  // Fetch DangKyHocPhan reports
  const fetchDangKyHocPhanReports = React.useCallback(async () => {
    setIsLoadingDangKyReports(true)
    setDangKyError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/bao-cao-dang-ky-hoc-phan")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setDangKyError(data?.message ?? "Không thể tải danh sách báo cáo")
        return
      }

      const data = await response.json()
      setDangKyHocPhanReports(data.data ?? [])
    } catch {
      setDangKyError("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingDangKyReports(false)
    }
  }, [])

  // Fetch DangKyHocPhan report details
  const fetchDangKyReportDetails = React.useCallback(async (maBaoCao: string) => {
    setIsLoadingDangKyDetails(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const params = new URLSearchParams({
        maBaoCao,
        sortField: dangKySortField,
        sortOrder: dangKySortOrder,
      })
      if (dangKyFilterMaMonHoc) params.append("filterMaMonHoc", dangKyFilterMaMonHoc)
      if (dangKyFilterTenMonHoc) params.append("filterTenMonHoc", dangKyFilterTenMonHoc)

      const response = await authenticatedFetch(`/api/bao-cao-dang-ky-hoc-phan?${params.toString()}`)

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        toast.error(data?.message ?? "Không thể tải chi tiết báo cáo")
        return
      }

      const data = await response.json()
      setDangKyReportDetails(data.data.chiTiet ?? [])
    } catch {
      toast.error("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingDangKyDetails(false)
    }
  }, [dangKySortField, dangKySortOrder, dangKyFilterMaMonHoc, dangKyFilterTenMonHoc])

  // Fetch ThuHocPhi reports
  const fetchThuHocPhiReports = React.useCallback(async () => {
    setIsLoadingThuHocPhiReports(true)
    setThuHocPhiError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/bao-cao-thu-hoc-phi")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setThuHocPhiError(data?.message ?? "Không thể tải danh sách báo cáo")
        return
      }

      const data = await response.json()
      setThuHocPhiReports(data.data ?? [])
    } catch {
      setThuHocPhiError("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingThuHocPhiReports(false)
    }
  }, [])

  // Fetch ThuHocPhi report details
  const fetchThuHocPhiReportDetails = React.useCallback(async (maBaoCao: string) => {
    setIsLoadingThuHocPhiDetails(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const params = new URLSearchParams({
        maBaoCao,
        sortField: thuHocPhiSortField,
        sortOrder: thuHocPhiSortOrder,
      })
      if (thuHocPhiFilterMaSinhVien) params.append("filterMaSinhVien", thuHocPhiFilterMaSinhVien)

      const response = await authenticatedFetch(`/api/bao-cao-thu-hoc-phi?${params.toString()}`)

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        toast.error(data?.message ?? "Không thể tải chi tiết báo cáo")
        return
      }

      const data = await response.json()
      setThuHocPhiReportDetails(data.data.chiTiet ?? [])
      setThuHocPhiTotals({
        tongSoTienDangKy: data.data.tongSoTienDangKy ?? 0,
        tongSoTienPhaiDong: data.data.tongSoTienPhaiDong ?? 0,
        tongSoTienConLai: data.data.tongSoTienConLai ?? 0,
      })
    } catch {
      toast.error("Không thể kết nối máy chủ")
    } finally {
      setIsLoadingThuHocPhiDetails(false)
    }
  }, [thuHocPhiSortField, thuHocPhiSortOrder, thuHocPhiFilterMaSinhVien])

  // Create DangKyHocPhan report
  const createDangKyReport = React.useCallback(async () => {
    if (!dangKyCreateForm.maHocKy || !dangKyCreateForm.namHoc) {
      toast.error("Vui lòng điền đầy đủ thông tin")
      return
    }

    setIsCreatingDangKyReport(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/bao-cao-dang-ky-hoc-phan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maHocKy: dangKyCreateForm.maHocKy,
          namHoc: dangKyCreateForm.namHoc,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Tạo báo cáo thất bại")
        return
      }

      toast.success("Tạo báo cáo thành công!")
      setDangKyCreateForm({ maHocKy: "", namHoc: "" })
      fetchDangKyHocPhanReports()
    } catch {
      toast.error("Lỗi khi tạo báo cáo")
    } finally {
      setIsCreatingDangKyReport(false)
    }
  }, [dangKyCreateForm, fetchDangKyHocPhanReports])

  // Create ThuHocPhi report
  const createThuHocPhiReport = React.useCallback(async () => {
    if (!thuHocPhiCreateForm.maHocKy || !thuHocPhiCreateForm.namHoc) {
      toast.error("Vui lòng điền đầy đủ thông tin")
      return
    }

    setIsCreatingThuHocPhiReport(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/bao-cao-thu-hoc-phi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maHocKy: thuHocPhiCreateForm.maHocKy,
          namHoc: thuHocPhiCreateForm.namHoc,
        }),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Tạo báo cáo thất bại")
        return
      }

      toast.success("Tạo báo cáo thành công!")
      setThuHocPhiCreateForm({ maHocKy: "", namHoc: "" })
      fetchThuHocPhiReports()
    } catch {
      toast.error("Lỗi khi tạo báo cáo")
    } finally {
      setIsCreatingThuHocPhiReport(false)
    }
  }, [thuHocPhiCreateForm, fetchThuHocPhiReports])

  // Load reports and dropdown data when authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      fetchNamHocList()
      if (activeSubPage === "dang-ky-hoc-phan") {
        fetchDangKyHocPhanReports()
      } else {
        fetchThuHocPhiReports()
      }
    }
  }, [isAuthenticated, activeSubPage, fetchDangKyHocPhanReports, fetchThuHocPhiReports, fetchNamHocList])

  // Fetch HocKy when NamHoc changes for DangKyHocPhan
  React.useEffect(() => {
    if (dangKyCreateForm.namHoc && typeof dangKyCreateForm.namHoc === 'number') {
      fetchDangKyHocKyList(dangKyCreateForm.namHoc)
      // Clear HocKy when NamHoc changes
      setDangKyCreateForm(prev => ({ ...prev, maHocKy: "" }))
    } else {
      setDangKyHocKyList([])
    }
  }, [dangKyCreateForm.namHoc, fetchDangKyHocKyList])

  // Fetch HocKy when NamHoc changes for ThuHocPhi
  React.useEffect(() => {
    if (thuHocPhiCreateForm.namHoc && typeof thuHocPhiCreateForm.namHoc === 'number') {
      fetchThuHocPhiHocKyList(thuHocPhiCreateForm.namHoc)
      // Clear HocKy when NamHoc changes
      setThuHocPhiCreateForm(prev => ({ ...prev, maHocKy: "" }))
    } else {
      setThuHocPhiHocKyList([])
    }
  }, [thuHocPhiCreateForm.namHoc, fetchThuHocPhiHocKyList])

  // Load details when report is selected
  React.useEffect(() => {
    if (selectedDangKyReport) {
      fetchDangKyReportDetails(selectedDangKyReport)
    }
  }, [selectedDangKyReport, fetchDangKyReportDetails])

  React.useEffect(() => {
    if (selectedThuHocPhiReport) {
      fetchThuHocPhiReportDetails(selectedThuHocPhiReport)
    }
  }, [selectedThuHocPhiReport, fetchThuHocPhiReportDetails])

  // Reload details when filters/sort change
  React.useEffect(() => {
    if (selectedDangKyReport) {
      fetchDangKyReportDetails(selectedDangKyReport)
    }
  }, [dangKySortField, dangKySortOrder, dangKyFilterMaMonHoc, dangKyFilterTenMonHoc, selectedDangKyReport, fetchDangKyReportDetails])

  React.useEffect(() => {
    if (selectedThuHocPhiReport) {
      fetchThuHocPhiReportDetails(selectedThuHocPhiReport)
    }
  }, [thuHocPhiSortField, thuHocPhiSortOrder, thuHocPhiFilterMaSinhVien, selectedThuHocPhiReport, fetchThuHocPhiReportDetails])

  // Sort handlers
  const handleDangKySort = (field: SortFieldDangKy) => {
    if (dangKySortField === field) {
      setDangKySortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setDangKySortField(field)
      setDangKySortOrder("asc")
    }
  }

  const handleThuHocPhiSort = (field: SortFieldThuHocPhi) => {
    if (thuHocPhiSortField === field) {
      setThuHocPhiSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setThuHocPhiSortField(field)
      setThuHocPhiSortOrder("asc")
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
  }

  const SortIcon = ({ field, currentField, order }: { field: string; currentField: string; order: SortOrder }) => {
    if (field !== currentField) return null
    return order === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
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
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Báo cáo
            </h1>
            <p className="text-muted-foreground mt-1">
              Quản lý và xem các báo cáo đăng ký học phần và thu học phí
            </p>
          </div>

          <div className="flex bg-muted p-1 rounded-lg self-start">
            <Button 
              variant={activeSubPage === "dang-ky-hoc-phan" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeSubPage === "dang-ky-hoc-phan" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveSubPage("dang-ky-hoc-phan")
                setSelectedDangKyReport(null)
                setSelectedThuHocPhiReport(null)
              }}
            >
              <BookOpen className="size-4 mr-2" />
              Đăng ký học phần
            </Button>
            <Button 
              variant={activeSubPage === "thu-hoc-phi" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeSubPage === "thu-hoc-phi" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveSubPage("thu-hoc-phi")
                setSelectedDangKyReport(null)
                setSelectedThuHocPhiReport(null)
              }}
            >
              <Receipt className="size-4 mr-2" />
              Thu học phí
            </Button>
          </div>
        </div>

        {activeSubPage === "dang-ky-hoc-phan" ? (
          <div className="space-y-6">
            {/* Create Report Form */}
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="size-5 text-primary" />
                  Tạo báo cáo mới
                </CardTitle>
                <CardDescription>
                  Tạo báo cáo kết quả đăng ký học phần cho học kỳ và năm học cụ thể
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dangKyNamHoc">Năm học <span className="text-destructive">*</span></Label>
                    <select
                      id="dangKyNamHoc"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      value={dangKyCreateForm.namHoc}
                      onChange={(e) => setDangKyCreateForm(prev => ({ 
                        ...prev, 
                        namHoc: e.target.value ? parseInt(e.target.value) : "",
                        maHocKy: "" // Clear HocKy when NamHoc changes
                      }))}
                      disabled={isLoadingNamHoc}
                    >
                      <option value="">-- Chọn năm học --</option>
                      {namHocList.map((namHoc) => (
                        <option key={namHoc} value={namHoc}>
                          {namHoc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dangKyMaHocKy">Mã học kỳ <span className="text-destructive">*</span></Label>
                    <select
                      id="dangKyMaHocKy"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
                      value={dangKyCreateForm.maHocKy}
                      onChange={(e) => setDangKyCreateForm(prev => ({ ...prev, maHocKy: e.target.value }))}
                      disabled={!dangKyCreateForm.namHoc || isLoadingDangKyHocKy}
                    >
                      <option value="">-- Chọn học kỳ --</option>
                      {dangKyHocKyList.map((hocKy) => (
                        <option key={hocKy.maHocKy} value={hocKy.maHocKy}>
                          {hocKy.maHocKy} - {hocKy.tenHocKy}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <Button 
                      onClick={createDangKyReport}
                      disabled={isCreatingDangKyReport || !dangKyCreateForm.maHocKy || !dangKyCreateForm.namHoc}
                      className="w-full"
                    >
                      {isCreatingDangKyReport ? (
                        <>
                          <Loader2 className="size-4 mr-1 animate-spin" />
                          Đang tạo...
                        </>
                      ) : (
                        <>
                          <Plus className="size-4 mr-1" />
                          Tạo báo cáo
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Reports List */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  <FileText className="size-5 text-primary" />
                  Danh sách báo cáo
                </CardTitle>
                <CardDescription>
                  Tổng cộng {dangKyHocPhanReports.length} báo cáo
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingDangKyReports ? (
                  <div className="py-20 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : dangKyError ? (
                  <div className="py-20 text-center space-y-3">
                    <AlertCircle className="size-10 text-destructive mx-auto" />
                    <p className="text-destructive font-medium">{dangKyError}</p>
                    <Button variant="outline" size="sm" onClick={fetchDangKyHocPhanReports}>
                      Thử lại
                    </Button>
                  </div>
                ) : dangKyHocPhanReports.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-muted-foreground italic">Chưa có báo cáo nào</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                        <tr>
                          <th className="px-6 py-4 font-bold">Mã báo cáo</th>
                          <th className="px-6 py-4 font-bold">Học kỳ</th>
                          <th className="px-6 py-4 font-bold">Năm học</th>
                          <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {dangKyHocPhanReports.map((report) => (
                          <tr key={report.maBaoCao} className="bg-card hover:bg-accent/20 transition-colors group">
                            <td className="px-6 py-4 font-mono font-bold text-primary">{report.maBaoCao}</td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                              <Badge variant="secondary">{report.maHocKy}</Badge>
                            </td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">{report.namHoc}</td>
                            <td className="px-6 py-4 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedDangKyReport(report.maBaoCao)}
                                className="hover:bg-primary/10 hover:text-primary"
                              >
                                <Eye className="size-4 mr-1" />
                                Xem chi tiết
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Report Details */}
            {selectedDangKyReport && (
              <Card className="shadow-sm border-primary/10 overflow-hidden">
                <CardHeader className="pb-3 border-b border-border bg-accent/5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <FileText className="size-5 text-primary" />
                        Chi tiết báo cáo
                      </CardTitle>
                      <CardDescription>
                        Mã báo cáo: {selectedDangKyReport}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedDangKyReport(null)}
                    >
                      <X className="size-4 mr-1" />
                      Đóng
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Lọc theo mã môn học..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={dangKyFilterMaMonHoc}
                        onChange={(e) => setDangKyFilterMaMonHoc(e.target.value)}
                      />
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Lọc theo tên môn học..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={dangKyFilterTenMonHoc}
                        onChange={(e) => setDangKyFilterTenMonHoc(e.target.value)}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {isLoadingDangKyDetails ? (
                    <div className="py-20 flex justify-center">
                      <Loader2 className="size-8 animate-spin text-primary/60" />
                    </div>
                  ) : dangKyReportDetails.length === 0 ? (
                    <div className="py-20 text-center">
                      <p className="text-muted-foreground italic">Không có dữ liệu</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                          <tr>
                            <th 
                              className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                              onClick={() => handleDangKySort("maMonHoc")}
                            >
                              <div className="flex items-center gap-1">
                                Mã môn học
                                <SortIcon field="maMonHoc" currentField={dangKySortField} order={dangKySortOrder} />
                              </div>
                            </th>
                            <th 
                              className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                              onClick={() => handleDangKySort("tenMonHoc")}
                            >
                              <div className="flex items-center gap-1">
                                Tên môn học
                                <SortIcon field="tenMonHoc" currentField={dangKySortField} order={dangKySortOrder} />
                              </div>
                            </th>
                            <th 
                              className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                              onClick={() => handleDangKySort("soLuongDangKy")}
                            >
                              <div className="flex items-center gap-1">
                                Số lượng đăng ký
                                <SortIcon field="soLuongDangKy" currentField={dangKySortField} order={dangKySortOrder} />
                              </div>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {dangKyReportDetails.map((detail) => (
                            <tr key={detail.maMonHoc} className="bg-card hover:bg-accent/20 transition-colors">
                              <td className="px-6 py-4 font-mono font-bold text-primary">{detail.maMonHoc}</td>
                              <td className="px-6 py-4 font-medium text-foreground">{detail.tenMonHoc}</td>
                              <td className="px-6 py-4">
                                <Badge variant="secondary">{detail.soLuongDangKy}</Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Create Report Form */}
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  <Plus className="size-5 text-primary" />
                  Tạo báo cáo mới
                </CardTitle>
                <CardDescription>
                  Tạo báo cáo thu học phí cho học kỳ và năm học cụ thể
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="thuHocPhiNamHoc">Năm học <span className="text-destructive">*</span></Label>
                    <select
                      id="thuHocPhiNamHoc"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      value={thuHocPhiCreateForm.namHoc}
                      onChange={(e) => setThuHocPhiCreateForm(prev => ({ 
                        ...prev, 
                        namHoc: e.target.value ? parseInt(e.target.value) : "",
                        maHocKy: "" // Clear HocKy when NamHoc changes
                      }))}
                      disabled={isLoadingNamHoc}
                    >
                      <option value="">-- Chọn năm học --</option>
                      {namHocList.map((namHoc) => (
                        <option key={namHoc} value={namHoc}>
                          {namHoc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="thuHocPhiMaHocKy">Mã học kỳ <span className="text-destructive">*</span></Label>
                    <select
                      id="thuHocPhiMaHocKy"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50 disabled:cursor-not-allowed"
                      value={thuHocPhiCreateForm.maHocKy}
                      onChange={(e) => setThuHocPhiCreateForm(prev => ({ ...prev, maHocKy: e.target.value }))}
                      disabled={!thuHocPhiCreateForm.namHoc || isLoadingThuHocPhiHocKy}
                    >
                      <option value="">-- Chọn học kỳ --</option>
                      {thuHocPhiHocKyList.map((hocKy) => (
                        <option key={hocKy.maHocKy} value={hocKy.maHocKy}>
                          {hocKy.maHocKy} - {hocKy.tenHocKy}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <Button 
                      onClick={createThuHocPhiReport}
                      disabled={isCreatingThuHocPhiReport || !thuHocPhiCreateForm.maHocKy || !thuHocPhiCreateForm.namHoc}
                      className="w-full"
                    >
                      {isCreatingThuHocPhiReport ? (
                        <>
                          <Loader2 className="size-4 mr-1 animate-spin" />
                          Đang tạo...
                        </>
                      ) : (
                        <>
                          <Plus className="size-4 mr-1" />
                          Tạo báo cáo
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Reports List */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  <FileText className="size-5 text-primary" />
                  Danh sách báo cáo
                </CardTitle>
                <CardDescription>
                  Tổng cộng {thuHocPhiReports.length} báo cáo
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {isLoadingThuHocPhiReports ? (
                  <div className="py-20 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : thuHocPhiError ? (
                  <div className="py-20 text-center space-y-3">
                    <AlertCircle className="size-10 text-destructive mx-auto" />
                    <p className="text-destructive font-medium">{thuHocPhiError}</p>
                    <Button variant="outline" size="sm" onClick={fetchThuHocPhiReports}>
                      Thử lại
                    </Button>
                  </div>
                ) : thuHocPhiReports.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-muted-foreground italic">Chưa có báo cáo nào</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                        <tr>
                          <th className="px-6 py-4 font-bold">Mã báo cáo</th>
                          <th className="px-6 py-4 font-bold">Học kỳ</th>
                          <th className="px-6 py-4 font-bold">Năm học</th>
                          <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {thuHocPhiReports.map((report) => (
                          <tr key={report.maBaoCao} className="bg-card hover:bg-accent/20 transition-colors group">
                            <td className="px-6 py-4 font-mono font-bold text-primary">{report.maBaoCao}</td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                              <Badge variant="secondary">{report.maHocKy}</Badge>
                            </td>
                            <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">{report.namHoc}</td>
                            <td className="px-6 py-4 text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedThuHocPhiReport(report.maBaoCao)}
                                className="hover:bg-primary/10 hover:text-primary"
                              >
                                <Eye className="size-4 mr-1" />
                                Xem chi tiết
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Report Details */}
            {selectedThuHocPhiReport && (
              <Card className="shadow-sm border-primary/10 overflow-hidden">
                <CardHeader className="pb-3 border-b border-border bg-accent/5">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <CardTitle className="text-xl flex items-center gap-2">
                        <FileText className="size-5 text-primary" />
                        Chi tiết báo cáo
                      </CardTitle>
                      <CardDescription>
                        Mã báo cáo: {selectedThuHocPhiReport}
                      </CardDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedThuHocPhiReport(null)}
                    >
                      <X className="size-4 mr-1" />
                      Đóng
                    </Button>
                  </div>
                  <div className="mt-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Lọc theo mã sinh viên..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={thuHocPhiFilterMaSinhVien}
                        onChange={(e) => setThuHocPhiFilterMaSinhVien(e.target.value)}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {isLoadingThuHocPhiDetails ? (
                    <div className="py-20 flex justify-center">
                      <Loader2 className="size-8 animate-spin text-primary/60" />
                    </div>
                  ) : thuHocPhiReportDetails.length === 0 ? (
                    <div className="py-20 text-center">
                      <p className="text-muted-foreground italic">Không có dữ liệu</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                          <tr>
                            <th 
                              className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                              onClick={() => handleThuHocPhiSort("maSinhVien")}
                            >
                              <div className="flex items-center gap-1">
                                Mã sinh viên
                                <SortIcon field="maSinhVien" currentField={thuHocPhiSortField} order={thuHocPhiSortOrder} />
                              </div>
                            </th>
                            <th 
                              className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors text-right"
                              onClick={() => handleThuHocPhiSort("soTienDangKy")}
                            >
                              <div className="flex items-center justify-end gap-1">
                                Số tiền đăng ký
                                <SortIcon field="soTienDangKy" currentField={thuHocPhiSortField} order={thuHocPhiSortOrder} />
                              </div>
                            </th>
                            <th 
                              className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors text-right"
                              onClick={() => handleThuHocPhiSort("soTienPhaiDong")}
                            >
                              <div className="flex items-center justify-end gap-1">
                                Số tiền phải đóng
                                <SortIcon field="soTienPhaiDong" currentField={thuHocPhiSortField} order={thuHocPhiSortOrder} />
                              </div>
                            </th>
                            <th 
                              className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors text-right"
                              onClick={() => handleThuHocPhiSort("soTienConLai")}
                            >
                              <div className="flex items-center justify-end gap-1">
                                Số tiền còn lại
                                <SortIcon field="soTienConLai" currentField={thuHocPhiSortField} order={thuHocPhiSortOrder} />
                              </div>
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {thuHocPhiReportDetails.map((detail) => (
                            <tr key={detail.maSinhVien} className="bg-card hover:bg-accent/20 transition-colors">
                              <td className="px-6 py-4 font-mono font-bold text-primary">{detail.maSinhVien}</td>
                              <td className="px-6 py-4 text-right font-medium">{formatCurrency(detail.soTienDangKy)}</td>
                              <td className="px-6 py-4 text-right font-medium text-primary">{formatCurrency(detail.soTienPhaiDong)}</td>
                              <td className={cn(
                                "px-6 py-4 text-right font-medium",
                                detail.soTienConLai > 0 ? "text-destructive" : "text-green-600 dark:text-green-500"
                              )}>
                                {formatCurrency(detail.soTienConLai)}
                              </td>
                            </tr>
                          ))}
                          {thuHocPhiTotals && (
                            <tr className="bg-primary/5 font-bold border-t-2 border-primary">
                              <td className="px-6 py-4">TỔNG CỘNG</td>
                              <td className="px-6 py-4 text-right">{formatCurrency(thuHocPhiTotals.tongSoTienDangKy)}</td>
                              <td className="px-6 py-4 text-right text-primary">{formatCurrency(thuHocPhiTotals.tongSoTienPhaiDong)}</td>
                              <td className={cn(
                                "px-6 py-4 text-right",
                                thuHocPhiTotals.tongSoTienConLai > 0 ? "text-destructive" : "text-green-600 dark:text-green-500"
                              )}>
                                {formatCurrency(thuHocPhiTotals.tongSoTienConLai)}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

