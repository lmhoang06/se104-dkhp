"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  Calendar,
  Plus,
  Loader2, 
  AlertCircle,
  Edit,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Save,
  Clock,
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
type HocKy = {
  maHocKy: string
  tenHocKy: string
}

type HanDongHocPhi = {
  maThoiHan: string
  maHocKy: string
  namHoc: number
  thoiHanDong: string
  hocKy: {
    maHocKy: string
    tenHocKy: string
  } | null
}

type ViewType = "danh-sach" | "them-moi"
type SortOrder = "asc" | "desc"
type SortField = "thoiHanDong" | "maHocKy" | "namHoc"

export default function QuanLyHocPhiPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("danh-sach")
  const [editingDeadline, setEditingDeadline] = React.useState<HanDongHocPhi | null>(null)

  // Current HocKy and NamHoc (for add/edit)
  const [currentHocKy, setCurrentHocKy] = React.useState<string>("")
  const [currentNamHoc, setCurrentNamHoc] = React.useState<number | null>(null)
  const [isLoadingCurrent, setIsLoadingCurrent] = React.useState(false)

  // List data state - all HanDongHocPhi grouped by HocKy-NamHoc
  const [allDeadlines, setAllDeadlines] = React.useState<HanDongHocPhi[]>([])
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // NamHoc and HocKy lists for fetching
  const [namHocList, setNamHocList] = React.useState<number[]>([])
  const [hocKyMap, setHocKyMap] = React.useState<Record<number, HocKy[]>>({})

  // Filter state
  const [filterNamHoc, setFilterNamHoc] = React.useState<number | "">("")
  const [filterHocKy, setFilterHocKy] = React.useState<string>("")
  const [filterDateFrom, setFilterDateFrom] = React.useState("")
  const [filterDateTo, setFilterDateTo] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<SortField>("thoiHanDong")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("desc")

  // Form state
  const [formData, setFormData] = React.useState({
    thoiHanDong: "",
  })
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({})

  // Delete confirmation state
  const [deletingDeadline, setDeletingDeadline] = React.useState<HanDongHocPhi | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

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

  // Fetch current HocKy and NamHoc
  const fetchCurrentHocKyNamHoc = React.useCallback(async () => {
    // Only fetch if we don't have both values
    if (currentHocKy && currentNamHoc !== null) return
    
    setIsLoadingCurrent(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/current-hoc-ky-nam-hoc")

      if (!response.ok) {
        return
      }

      const data = await response.json().catch(() => null)
      if (data?.data?.maHocKy && data?.data?.namHoc) {
        setCurrentHocKy(data.data.maHocKy)
        setCurrentNamHoc(data.data.namHoc)
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingCurrent(false)
    }
  }, [currentHocKy, currentNamHoc])

  // Fetch NamHoc list
  const fetchNamHocList = React.useCallback(async () => {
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
    }
  }, [])

  // Fetch HocKy list for a NamHoc
  const fetchHocKyList = React.useCallback(async (namHoc: number) => {
    if (hocKyMap[namHoc]) return // Already fetched

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/danh-sach-hoc-ky?namHoc=${namHoc}`)

      if (!response.ok) {
        return
      }

      const data = await response.json()
      setHocKyMap(prev => ({
        ...prev,
        [namHoc]: data.data ?? []
      }))
    } catch {
      // Silently fail
    }
  }, [hocKyMap])

  // Fetch all HanDongHocPhi
  const fetchAllDeadlines = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      // First, ensure we have NamHoc list
      let namHocListToUse = namHocList
      if (namHocListToUse.length === 0) {
        const response = await authenticatedFetch("/api/danh-sach-nam-hoc")
        if (response.ok) {
          const data = await response.json()
          namHocListToUse = data.data ?? []
          setNamHocList(namHocListToUse)
        }
      }

      // Fetch deadlines for each NamHoc-HocKy combination
      const allDeadlinesData: HanDongHocPhi[] = []
      
      for (const namHoc of namHocListToUse) {
        // Fetch HocKy list for this NamHoc
        let hocKyListForNamHoc = hocKyMap[namHoc]
        if (!hocKyListForNamHoc) {
          const response = await authenticatedFetch(`/api/danh-sach-hoc-ky?namHoc=${namHoc}`)
          if (response.ok) {
            const data = await response.json()
            hocKyListForNamHoc = data.data ?? []
            setHocKyMap(prev => ({
              ...prev,
              [namHoc]: hocKyListForNamHoc
            }))
          } else {
            hocKyListForNamHoc = []
          }
        }
        
        // Fetch deadlines for each HocKy
        for (const hocKy of hocKyListForNamHoc) {
          try {
            const response = await authenticatedFetch(
              `/api/lay-han-dong-hoc-phi?maHocKy=${encodeURIComponent(hocKy.maHocKy)}&namHoc=${namHoc}`
            )
            
            if (response.ok) {
              const data = await response.json()
              allDeadlinesData.push(...(data.data ?? []))
            }
          } catch {
            // Continue with next HocKy
          }
        }
      }

      setAllDeadlines(allDeadlinesData)
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [namHocList, hocKyMap])

  // Fetch data when authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      fetchNamHocList()
      fetchCurrentHocKyNamHoc() // Fetch current HocKy-NamHoc on page load
    }
  }, [isAuthenticated, fetchNamHocList, fetchCurrentHocKyNamHoc])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchAllDeadlines()
    }
  }, [isAuthenticated, fetchAllDeadlines])

  // Filter and sort deadlines
  const filteredAndSortedDeadlines = React.useMemo(() => {
    let result = [...allDeadlines]

    // Apply filters
    if (filterNamHoc && typeof filterNamHoc === "number") {
      result = result.filter(item => item.namHoc === filterNamHoc)
    }
    if (filterHocKy) {
      result = result.filter(item => item.maHocKy === filterHocKy)
    }
    if (filterDateFrom) {
      result = result.filter(item => item.thoiHanDong >= filterDateFrom)
    }
    if (filterDateTo) {
      result = result.filter(item => item.thoiHanDong <= filterDateTo)
    }

    // Apply sorting
    result.sort((a, b) => {
      let aVal: string | number
      let bVal: string | number
      
      if (sortField === "thoiHanDong") {
        aVal = a.thoiHanDong
        bVal = b.thoiHanDong
      } else if (sortField === "maHocKy") {
        aVal = a.maHocKy
        bVal = b.maHocKy
      } else {
        aVal = a.namHoc
        bVal = b.namHoc
      }
      
      const compare = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      return sortOrder === "asc" ? compare : -compare
    })

    return result
  }, [allDeadlines, filterNamHoc, filterHocKy, filterDateFrom, filterDateTo, sortField, sortOrder])

  // Group deadlines by HocKy-NamHoc
  const groupedDeadlines = React.useMemo(() => {
    const groups: Record<string, HanDongHocPhi[]> = {}
    
    filteredAndSortedDeadlines.forEach(deadline => {
      const key = `${deadline.maHocKy}-${deadline.namHoc}`
      if (!groups[key]) {
        groups[key] = []
      }
      groups[key].push(deadline)
    })
    
    return groups
  }, [filteredAndSortedDeadlines])

  // Handle sort change
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  // Handle form submit (add or edit)
  const handleSubmit = async () => {
    // Clear previous errors
    setFormErrors({})

    // Validate
    if (!formData.thoiHanDong) {
      setFormErrors({ thoiHanDong: "Vui lòng nhập ngày hạn đóng học phí" })
      return
    }

    const thoiHanDongDate = new Date(formData.thoiHanDong)
    if (isNaN(thoiHanDongDate.getTime())) {
      setFormErrors({ thoiHanDong: "Ngày hạn đóng học phí không hợp lệ" })
      return
    }

    // Validate: date must be >= today
    const now = new Date()
    const thoiHanDongDateOnly = new Date(thoiHanDongDate.getFullYear(), thoiHanDongDate.getMonth(), thoiHanDongDate.getDate())
    const todayDateOnly = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    if (thoiHanDongDateOnly < todayDateOnly) {
      setFormErrors({ thoiHanDong: "Ngày hạn đóng học phí không được trước ngày hiện tại" })
      return
    }

    // Validate: year must be current year <= year <= current year + 1
    const currentYear = now.getFullYear()
    const thoiHanDongYear = thoiHanDongDate.getFullYear()

    if (thoiHanDongYear < currentYear || thoiHanDongYear > currentYear + 1) {
      setFormErrors({ thoiHanDong: `Năm của ngày hạn đóng học phí phải trong khoảng ${currentYear} đến ${currentYear + 1}` })
      return
    }

    if (!currentHocKy || !currentNamHoc) {
      toast.error("Không thể xác định học kỳ và năm học hiện tại")
      return
    }

    // Validate: Check if HanDongHocPhi already exists for this HocKy-NamHoc (only when creating new)
    if (!editingDeadline) {
      const existingDeadline = allDeadlines.find(
        (d) => d.maHocKy === currentHocKy && d.namHoc === currentNamHoc
      )
      
      if (existingDeadline) {
        toast.error(
          `Đã tồn tại hạn đóng học phí cho học kỳ ${currentHocKy} - Năm học ${currentNamHoc}. Mỗi học kỳ-năm học chỉ có thể có một hạn đóng học phí.`
        )
        return
      }
    }

    setIsSubmitting(true)

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingDeadline) {
        // Update existing
        const response = await authenticatedFetch(
          `/api/quan-ly-han-dong-hoc-phi?maThoiHan=${encodeURIComponent(editingDeadline.maThoiHan)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              thoiHanDong: formData.thoiHanDong,
            }),
          }
        )

        const data = await response.json().catch(() => null)
        
        if (!response.ok) {
          toast.error(data?.message ?? "Không thể cập nhật hạn đóng học phí")
          return
        }

        toast.success("Cập nhật hạn đóng học phí thành công")
      } else {
        // Create new
        const response = await authenticatedFetch("/api/quan-ly-han-dong-hoc-phi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            maHocKy: currentHocKy,
            namHoc: currentNamHoc,
            thoiHanDong: formData.thoiHanDong,
          }),
        })

        const data = await response.json().catch(() => null)
        
        if (!response.ok) {
          toast.error(data?.message ?? "Không thể tạo hạn đóng học phí")
          return
        }

        toast.success("Tạo hạn đóng học phí thành công")
      }

      // Reset form
      setFormData({ thoiHanDong: "" })
      setEditingDeadline(null)
      setActiveView("danh-sach")
      
      // Refresh list
      await fetchAllDeadlines()
    } catch {
      toast.error("Lỗi khi lưu hạn đóng học phí")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deletingDeadline) return

    setIsDeleting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(
        `/api/quan-ly-han-dong-hoc-phi?maThoiHan=${encodeURIComponent(deletingDeadline.maThoiHan)}`,
        { method: "DELETE" }
      )

      const data = await response.json().catch(() => null)
      
      if (!response.ok) {
        toast.error(data?.message ?? "Không thể xóa hạn đóng học phí")
        return
      }

      toast.success("Xóa hạn đóng học phí thành công")
      setDeletingDeadline(null)
      await fetchAllDeadlines()
    } catch {
      toast.error("Lỗi khi xóa hạn đóng học phí")
    } finally {
      setIsDeleting(false)
    }
  }

  // Handle edit button click
  const handleEdit = (deadline: HanDongHocPhi) => {
    // Only allow editing for current HocKy-NamHoc
    if (deadline.maHocKy !== currentHocKy || deadline.namHoc !== currentNamHoc) {
      toast.error("Chỉ có thể chỉnh sửa hạn đóng học phí của học kỳ và năm học hiện tại")
      return
    }

    setEditingDeadline(deadline)
    setFormData({ thoiHanDong: deadline.thoiHanDong })
    setActiveView("them-moi")
  }

  // Clear filters
  const clearFilters = () => {
    setFilterNamHoc("")
    setFilterHocKy("")
    setFilterDateFrom("")
    setFilterDateTo("")
  }

  const hasFilters = filterNamHoc || filterHocKy || filterDateFrom || filterDateTo

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  // Get available HocKy for filter
  const availableHocKyForFilter = React.useMemo(() => {
    if (!filterNamHoc || typeof filterNamHoc !== "number") return []
    return hocKyMap[filterNamHoc] || []
  }, [filterNamHoc, hocKyMap])

  // Check if HanDongHocPhi already exists for current HocKy-NamHoc
  const existingDeadlineForCurrent = React.useMemo(() => {
    if (!currentHocKy || currentNamHoc === null) return null
    return allDeadlines.find(
      (d) => d.maHocKy === currentHocKy && d.namHoc === currentNamHoc
    ) || null
  }, [allDeadlines, currentHocKy, currentNamHoc])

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
              Quản lý hạn đóng học phí
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem và quản lý hạn đóng học phí theo học kỳ và năm học
            </p>
          </div>

          <div className="flex bg-muted p-1 rounded-lg self-start">
            <Button 
              variant={activeView === "danh-sach" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "danh-sach" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("danh-sach")
                setEditingDeadline(null)
                setFormData({ thoiHanDong: "" })
              }}
            >
              <Calendar className="size-4 mr-2" />
              Danh sách
            </Button>
            <Button 
              variant={activeView === "them-moi" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "them-moi" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => setActiveView("them-moi")}
            >
              <Plus className="size-4 mr-2" />
              {editingDeadline ? "Chỉnh sửa" : "Thêm mới"}
            </Button>
          </div>
        </div>

        {activeView === "danh-sach" ? (
          <>
            {/* Filters */}
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Search className="size-5 text-primary" />
                      Bộ lọc
                    </CardTitle>
                    <CardDescription>
                      Lọc hạn đóng học phí theo học kỳ, năm học hoặc ngày
                    </CardDescription>
                  </div>
                  {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      <X className="size-4 mr-1" />
                      Xóa bộ lọc
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="filterNamHoc">Năm học</Label>
                    <select
                      id="filterNamHoc"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      value={filterNamHoc}
                      onChange={(e) => {
                        const value = e.target.value === "" ? "" : parseInt(e.target.value, 10)
                        setFilterNamHoc(value)
                        setFilterHocKy("") // Reset HocKy when NamHoc changes
                        if (value && typeof value === "number") {
                          fetchHocKyList(value)
                        }
                      }}
                    >
                      <option value="">-- Tất cả năm học --</option>
                      {namHocList.map((namHoc) => (
                        <option key={namHoc} value={namHoc}>
                          {namHoc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="filterHocKy">Học kỳ</Label>
                    <select
                      id="filterHocKy"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      value={filterHocKy}
                      onChange={(e) => setFilterHocKy(e.target.value)}
                      disabled={!filterNamHoc || typeof filterNamHoc !== "number"}
                    >
                      <option value="">-- Tất cả học kỳ --</option>
                      {availableHocKyForFilter.map((hocKy) => (
                        <option key={hocKy.maHocKy} value={hocKy.maHocKy}>
                          {hocKy.maHocKy} - {hocKy.tenHocKy}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="filterDateFrom">Từ ngày</Label>
                    <Input
                      id="filterDateFrom"
                      type="date"
                      className="border-primary/20 focus-visible:ring-primary/30"
                      value={filterDateFrom}
                      onChange={(e) => setFilterDateFrom(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="filterDateTo">Đến ngày</Label>
                    <Input
                      id="filterDateTo"
                      type="date"
                      className="border-primary/20 focus-visible:ring-primary/30"
                      value={filterDateTo}
                      onChange={(e) => setFilterDateTo(e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* List View */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Clock className="size-5 text-primary" />
                    Danh sách hạn đóng học phí
                  </CardTitle>
                  <CardDescription>
                    Tổng cộng {filteredAndSortedDeadlines.length} hạn đóng học phí
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="py-20 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : error ? (
                  <div className="py-20 text-center space-y-3">
                    <AlertCircle className="size-10 text-destructive mx-auto" />
                    <p className="text-destructive font-medium">{error}</p>
                    <Button variant="outline" size="sm" onClick={fetchAllDeadlines}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredAndSortedDeadlines.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-muted-foreground italic">
                      {hasFilters ? "Không tìm thấy hạn đóng học phí nào phù hợp" : "Chưa có hạn đóng học phí nào"}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                        <tr>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleSort("namHoc")}
                          >
                            <div className="flex items-center gap-1">
                              Năm học
                              <SortIcon field="namHoc" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleSort("maHocKy")}
                          >
                            <div className="flex items-center gap-1">
                              Học kỳ
                              <SortIcon field="maHocKy" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleSort("thoiHanDong")}
                          >
                            <div className="flex items-center gap-1">
                              Hạn đóng học phí
                              <SortIcon field="thoiHanDong" />
                            </div>
                          </th>
                          <th className="px-6 py-4 font-bold">Mã thời hạn</th>
                          <th className="px-6 py-4 font-bold">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredAndSortedDeadlines.map((deadline) => {
                          const isCurrent = deadline.maHocKy === currentHocKy && deadline.namHoc === currentNamHoc
                          return (
                            <tr 
                              key={deadline.maThoiHan} 
                              className="bg-card hover:bg-accent/20 transition-colors group"
                            >
                              <td className="px-6 py-4 font-medium text-foreground">{deadline.namHoc}</td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono font-bold text-primary">{deadline.maHocKy}</span>
                                  {deadline.hocKy && (
                                    <span className="text-muted-foreground text-sm">- {deadline.hocKy.tenHocKy}</span>
                                  )}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <Badge variant="secondary" className="text-xs">
                                  {new Date(deadline.thoiHanDong).toLocaleDateString("vi-VN")}
                                </Badge>
                              </td>
                              <td className="px-6 py-4 font-mono text-muted-foreground group-hover:text-foreground">
                                {deadline.maThoiHan}
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-2">
                                  {isCurrent && (
                                    <>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleEdit(deadline)}
                                        className="h-8 w-8 p-0"
                                      >
                                        <Edit className="size-4 text-primary" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setDeletingDeadline(deadline)}
                                        className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                      >
                                        <Trash2 className="size-4" />
                                      </Button>
                                    </>
                                  )}
                                  {!isCurrent && (
                                    <span className="text-xs text-muted-foreground italic">
                                      Chỉ chỉnh sửa học kỳ hiện tại
                                    </span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          /* Add/Edit View */
          <>
            {/* Current HocKy-NamHoc Display */}
            <Card className="shadow-sm border-primary/10">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="size-5 text-primary" />
                  Học kỳ và năm học hiện tại
                </CardTitle>
                <CardDescription>
                  {currentHocKy && currentNamHoc ? (
                    `Học kỳ: ${currentHocKy} - Năm học: ${currentNamHoc}`
                  ) : (
                    "Đang tải thông tin học kỳ và năm học hiện tại..."
                  )}
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <CardTitle className="text-xl flex items-center gap-2">
                  {editingDeadline ? (
                    <>
                      <Edit className="size-5 text-primary" />
                      Chỉnh sửa hạn đóng học phí
                    </>
                  ) : (
                    <>
                      <Plus className="size-5 text-primary" />
                      Thêm hạn đóng học phí mới
                    </>
                  )}
                </CardTitle>
                <CardDescription>
                  {currentHocKy && currentNamHoc ? (
                    `Hạn đóng học phí sẽ được ${editingDeadline ? "cập nhật" : "thêm"} cho học kỳ: ${currentHocKy} - Năm học: ${currentNamHoc}`
                  ) : (
                    "Hạn đóng học phí sẽ được thêm vào học kỳ và năm học hiện tại (từ cấu hình hệ thống)"
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {isLoadingCurrent ? (
                  <div className="py-12 flex justify-center">
                    <Loader2 className="size-8 animate-spin text-primary/60" />
                  </div>
                ) : !currentHocKy || !currentNamHoc ? (
                  <div className="py-12 text-center">
                    <AlertCircle className="size-10 text-destructive mx-auto mb-3" />
                    <p className="text-destructive font-medium">Không thể xác định học kỳ và năm học hiện tại</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Warning if deadline already exists */}
                    {!editingDeadline && existingDeadlineForCurrent && (
                      <div className="flex items-start gap-3 p-4 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
                        <AlertCircle className="size-5 text-amber-600 dark:text-amber-500 shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-amber-800 dark:text-amber-200">
                            Đã tồn tại hạn đóng học phí
                          </p>
                          <p className="text-xs mt-1 text-amber-700 dark:text-amber-300">
                            Học kỳ {currentHocKy} - Năm học {currentNamHoc} đã có hạn đóng học phí:{" "}
                            <span className="font-medium">
                              {new Date(existingDeadlineForCurrent.thoiHanDong).toLocaleDateString("vi-VN")}
                            </span>
                            . Mỗi học kỳ-năm học chỉ có thể có một hạn đóng học phí. Vui lòng chỉnh sửa hạn đóng học phí hiện có thay vì tạo mới.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label htmlFor="thoiHanDong">
                        Ngày hạn đóng học phí <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="thoiHanDong"
                        type="date"
                        className={cn(
                          "border-primary/20 focus-visible:ring-primary/30",
                          formErrors.thoiHanDong && "border-destructive"
                        )}
                        value={formData.thoiHanDong}
                        onChange={(e) => {
                          setFormData({ thoiHanDong: e.target.value })
                          if (formErrors.thoiHanDong) {
                            setFormErrors(prev => {
                              const next = { ...prev }
                              delete next.thoiHanDong
                              return next
                            })
                          }
                        }}
                      />
                      {formErrors.thoiHanDong && (
                        <p className="text-sm text-destructive">{formErrors.thoiHanDong}</p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Ngày hạn đóng học phí phải từ hôm nay trở đi và trong năm {new Date().getFullYear()} hoặc {new Date().getFullYear() + 1}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-3 pt-4 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setFormData({ thoiHanDong: "" })
                          setEditingDeadline(null)
                          setActiveView("danh-sach")
                        }}
                        disabled={isSubmitting}
                      >
                        <X className="size-4 mr-1" />
                        Hủy
                      </Button>
                      <Button 
                        onClick={handleSubmit}
                        disabled={isSubmitting || !formData.thoiHanDong || (!editingDeadline && existingDeadlineForCurrent !== null)}
                        title={!editingDeadline && existingDeadlineForCurrent !== null ? "Đã tồn tại hạn đóng học phí cho học kỳ này. Vui lòng chỉnh sửa hạn đóng học phí hiện có." : undefined}
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="size-4 mr-1 animate-spin" />
                            Đang lưu...
                          </>
                        ) : (
                          <>
                            <Save className="size-4 mr-1" />
                            {editingDeadline ? "Cập nhật" : "Thêm mới"}
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {/* Delete Confirmation Dialog */}
        {deletingDeadline && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <Card className="w-full max-w-md mx-4 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  Bạn có chắc chắn muốn xóa hạn đóng học phí này?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-accent/50 p-4 rounded-lg mb-4">
                  <p className="font-medium">Mã thời hạn: {deletingDeadline.maThoiHan}</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    Học kỳ: {deletingDeadline.maHocKy} - Năm học: {deletingDeadline.namHoc}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    Hạn đóng: {new Date(deletingDeadline.thoiHanDong).toLocaleDateString("vi-VN")}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Hành động này không thể hoàn tác. Hạn đóng học phí sẽ bị xóa khỏi hệ thống.
                </p>
              </CardContent>
              <div className="flex justify-end gap-3 p-6 pt-0">
                <Button
                  variant="outline"
                  onClick={() => setDeletingDeadline(null)}
                  disabled={isDeleting}
                >
                  Hủy
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isDeleting}
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="size-4 mr-1 animate-spin" />
                      Đang xóa...
                    </>
                  ) : (
                    <>
                      <Trash2 className="size-4 mr-1" />
                      Xóa
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}

