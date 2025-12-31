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
  BookOpen,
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
type HocKyTrongNam = {
  maHocKy: string
  tenHocKy: string
  namHoc: number
  ngayBatDauDKHP: string
  ngayKetThucDKHP: string
  hanDongHocPhi: string
}

type ViewType = "danh-sach" | "them-moi"
type SortOrder = "asc" | "desc"
type SortField = "maHocKy" | "tenHocKy" | "namHoc" | "ngayBatDauDKHP" | "ngayKetThucDKHP" | "hanDongHocPhi"

export default function QuanLyHocKyPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("danh-sach")
  const [editingHocKy, setEditingHocKy] = React.useState<HocKyTrongNam | null>(null)

  // List data state
  const [hocKyList, setHocKyList] = React.useState<HocKyTrongNam[]>([])
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  // Filter state
  const [filterNamHoc, setFilterNamHoc] = React.useState<number | "">("")
  const [searchQuery, setSearchQuery] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<SortField>("namHoc")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("desc")

  // Form state
  const [formData, setFormData] = React.useState({
    maHocKy: "",
    tenHocKy: "",
    namHoc: "" as number | "",
    ngayBatDauDKHP: "",
    ngayKetThucDKHP: "",
    hanDongHocPhi: "",
  })
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({})

  // Delete confirmation state
  const [deletingHocKy, setDeletingHocKy] = React.useState<HocKyTrongNam | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // NamHoc list for filter
  const [namHocList, setNamHocList] = React.useState<number[]>([])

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

  // Fetch all HocKy
  const fetchHocKyList = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      let url = "/api/quan-ly-hoc-ky"
      if (filterNamHoc && typeof filterNamHoc === "number") {
        url += `?namHoc=${filterNamHoc}`
      }

      const response = await authenticatedFetch(url)

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách học kỳ")
        return
      }

      const data = await response.json()
      setHocKyList(data.data ?? [])
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [filterNamHoc])

  // Fetch data when authenticated
  React.useEffect(() => {
    if (isAuthenticated) {
      fetchNamHocList()
      fetchHocKyList()
    }
  }, [isAuthenticated, fetchNamHocList, fetchHocKyList])

  // Filter and sort HocKy
  const filteredAndSortedHocKy = React.useMemo(() => {
    let result = [...hocKyList]

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(item => 
        item.maHocKy.toLowerCase().includes(query) ||
        item.tenHocKy.toLowerCase().includes(query) ||
        item.namHoc.toString().includes(query)
      )
    }

    // Apply sorting
    result.sort((a, b) => {
      let aVal: string | number
      let bVal: string | number
      
      if (sortField === "maHocKy") {
        aVal = a.maHocKy
        bVal = b.maHocKy
      } else if (sortField === "tenHocKy") {
        aVal = a.tenHocKy
        bVal = b.tenHocKy
      } else if (sortField === "namHoc") {
        aVal = a.namHoc
        bVal = b.namHoc
      } else if (sortField === "ngayBatDauDKHP") {
        aVal = a.ngayBatDauDKHP
        bVal = b.ngayBatDauDKHP
      } else if (sortField === "ngayKetThucDKHP") {
        aVal = a.ngayKetThucDKHP
        bVal = b.ngayKetThucDKHP
      } else {
        aVal = a.hanDongHocPhi
        bVal = b.hanDongHocPhi
      }
      
      const compare = aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      return sortOrder === "asc" ? compare : -compare
    })

    return result
  }, [hocKyList, searchQuery, sortField, sortOrder])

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

    // Validate required fields
    const errors: Record<string, string> = {}

    if (!formData.maHocKy.trim()) {
      errors.maHocKy = "Vui lòng nhập mã học kỳ"
    }

    if (!formData.tenHocKy.trim()) {
      errors.tenHocKy = "Vui lòng nhập tên học kỳ"
    }

    if (formData.namHoc === "" || typeof formData.namHoc !== "number" || formData.namHoc < 2000) {
      errors.namHoc = "Vui lòng nhập năm học (>= 2000)"
    }

    if (!formData.ngayBatDauDKHP) {
      errors.ngayBatDauDKHP = "Vui lòng chọn ngày bắt đầu đăng ký học phần"
    }

    if (!formData.ngayKetThucDKHP) {
      errors.ngayKetThucDKHP = "Vui lòng chọn ngày kết thúc đăng ký học phần"
    }

    if (!formData.hanDongHocPhi) {
      errors.hanDongHocPhi = "Vui lòng chọn hạn đóng học phí"
    }

    // Validate dates
    if (formData.ngayBatDauDKHP && formData.ngayKetThucDKHP) {
      const ngayBatDau = new Date(formData.ngayBatDauDKHP)
      const ngayKetThuc = new Date(formData.ngayKetThucDKHP)
      
      if (ngayBatDau > ngayKetThuc) {
        errors.ngayKetThucDKHP = "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu"
      }
    }

    // Validate year constraints
    if (formData.namHoc !== "" && typeof formData.namHoc === "number") {
      const namHoc = formData.namHoc
      
      if (formData.ngayBatDauDKHP) {
        const ngayBatDau = new Date(formData.ngayBatDauDKHP)
        if (ngayBatDau.getFullYear() < namHoc) {
          errors.ngayBatDauDKHP = `Năm của ngày bắt đầu phải >= ${namHoc}`
        }
      }
      
      if (formData.ngayKetThucDKHP) {
        const ngayKetThuc = new Date(formData.ngayKetThucDKHP)
        if (ngayKetThuc.getFullYear() < namHoc) {
          errors.ngayKetThucDKHP = `Năm của ngày kết thúc phải >= ${namHoc}`
        }
      }
      
      if (formData.hanDongHocPhi) {
        const hanDongHocPhi = new Date(formData.hanDongHocPhi)
        if (hanDongHocPhi.getFullYear() < namHoc) {
          errors.hanDongHocPhi = `Năm của hạn đóng học phí phải >= ${namHoc}`
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors)
      return
    }

    setIsSubmitting(true)

    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingHocKy) {
        // Update existing
        const response = await authenticatedFetch(
          `/api/quan-ly-hoc-ky?maHocKy=${encodeURIComponent(editingHocKy.maHocKy)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tenHocKy: formData.tenHocKy.trim(),
              namHoc: formData.namHoc,
              ngayBatDauDKHP: formData.ngayBatDauDKHP,
              ngayKetThucDKHP: formData.ngayKetThucDKHP,
              hanDongHocPhi: formData.hanDongHocPhi,
            }),
          }
        )

        const data = await response.json().catch(() => null)
        
        if (!response.ok) {
          toast.error(data?.message ?? "Không thể cập nhật học kỳ")
          return
        }

        toast.success("Cập nhật học kỳ thành công")
      } else {
        // Create new
        const response = await authenticatedFetch("/api/quan-ly-hoc-ky", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            maHocKy: formData.maHocKy.trim(),
            tenHocKy: formData.tenHocKy.trim(),
            namHoc: formData.namHoc,
            ngayBatDauDKHP: formData.ngayBatDauDKHP,
            ngayKetThucDKHP: formData.ngayKetThucDKHP,
            hanDongHocPhi: formData.hanDongHocPhi,
          }),
        })

        const data = await response.json().catch(() => null)
        
        if (!response.ok) {
          toast.error(data?.message ?? "Không thể tạo học kỳ")
          return
        }

        toast.success("Tạo học kỳ thành công")
      }

      // Reset form
      setFormData({
        maHocKy: "",
        tenHocKy: "",
        namHoc: "",
        ngayBatDauDKHP: "",
        ngayKetThucDKHP: "",
        hanDongHocPhi: "",
      })
      setEditingHocKy(null)
      setActiveView("danh-sach")
      
      // Refresh list
      await fetchHocKyList()
    } catch {
      toast.error("Lỗi khi lưu học kỳ")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deletingHocKy) return

    setIsDeleting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(
        `/api/quan-ly-hoc-ky?maHocKy=${encodeURIComponent(deletingHocKy.maHocKy)}`,
        { method: "DELETE" }
      )

      const data = await response.json().catch(() => null)
      
      if (!response.ok) {
        toast.error(data?.message ?? "Không thể xóa học kỳ")
        return
      }

      toast.success("Xóa học kỳ thành công")
      setDeletingHocKy(null)
      await fetchHocKyList()
    } catch {
      toast.error("Lỗi khi xóa học kỳ")
    } finally {
      setIsDeleting(false)
    }
  }

  // Handle edit button click
  const handleEdit = (hocKy: HocKyTrongNam) => {
    setEditingHocKy(hocKy)
    setFormData({
      maHocKy: hocKy.maHocKy,
      tenHocKy: hocKy.tenHocKy,
      namHoc: hocKy.namHoc,
      ngayBatDauDKHP: hocKy.ngayBatDauDKHP,
      ngayKetThucDKHP: hocKy.ngayKetThucDKHP,
      hanDongHocPhi: hocKy.hanDongHocPhi,
    })
    setActiveView("them-moi")
  }

  // Clear filters
  const clearFilters = () => {
    setFilterNamHoc("")
    setSearchQuery("")
  }

  const hasFilters = filterNamHoc || searchQuery

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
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
              Quản lý học kỳ
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem và quản lý học kỳ trong năm học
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
                setEditingHocKy(null)
                setFormData({
                  maHocKy: "",
                  tenHocKy: "",
                  namHoc: "",
                  ngayBatDauDKHP: "",
                  ngayKetThucDKHP: "",
                  hanDongHocPhi: "",
                })
              }}
            >
              <BookOpen className="size-4 mr-2" />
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
              {editingHocKy ? "Chỉnh sửa" : "Thêm mới"}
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
                      Lọc học kỳ theo năm học hoặc tìm kiếm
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="filterNamHoc">Năm học</Label>
                    <select
                      id="filterNamHoc"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                      value={filterNamHoc}
                      onChange={(e) => {
                        const value = e.target.value === "" ? "" : parseInt(e.target.value, 10)
                        setFilterNamHoc(value)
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
                    <Label htmlFor="searchQuery">Tìm kiếm</Label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                      <Input
                        id="searchQuery"
                        placeholder="Tìm theo mã, tên học kỳ hoặc năm học..."
                        className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* List View */}
            <Card className="shadow-sm border-primary/10 overflow-hidden">
              <CardHeader className="pb-3 border-b border-border bg-accent/5">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <Calendar className="size-5 text-primary" />
                    Danh sách học kỳ
                  </CardTitle>
                  <CardDescription>
                    Tổng cộng {filteredAndSortedHocKy.length} học kỳ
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
                    <Button variant="outline" size="sm" onClick={fetchHocKyList}>
                      Thử lại
                    </Button>
                  </div>
                ) : filteredAndSortedHocKy.length === 0 ? (
                  <div className="py-20 text-center">
                    <p className="text-muted-foreground italic">
                      {hasFilters ? "Không tìm thấy học kỳ nào phù hợp" : "Chưa có học kỳ nào"}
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
                              Mã học kỳ
                              <SortIcon field="maHocKy" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleSort("tenHocKy")}
                          >
                            <div className="flex items-center gap-1">
                              Tên học kỳ
                              <SortIcon field="tenHocKy" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleSort("ngayBatDauDKHP")}
                          >
                            <div className="flex items-center gap-1">
                              Ngày bắt đầu ĐKHP
                              <SortIcon field="ngayBatDauDKHP" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleSort("ngayKetThucDKHP")}
                          >
                            <div className="flex items-center gap-1">
                              Ngày kết thúc ĐKHP
                              <SortIcon field="ngayKetThucDKHP" />
                            </div>
                          </th>
                          <th 
                            className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                            onClick={() => handleSort("hanDongHocPhi")}
                          >
                            <div className="flex items-center gap-1">
                              Hạn đóng học phí
                              <SortIcon field="hanDongHocPhi" />
                            </div>
                          </th>
                          <th className="px-6 py-4 font-bold">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredAndSortedHocKy.map((hocKy) => (
                          <tr 
                            key={hocKy.maHocKy} 
                            className="bg-card hover:bg-accent/20 transition-colors group"
                          >
                            <td className="px-6 py-4 font-medium text-foreground">{hocKy.namHoc}</td>
                            <td className="px-6 py-4">
                              <span className="font-mono font-bold text-primary">{hocKy.maHocKy}</span>
                            </td>
                            <td className="px-6 py-4 font-medium text-foreground">{hocKy.tenHocKy}</td>
                            <td className="px-6 py-4">
                              <Badge variant="secondary" className="text-xs">
                                {new Date(hocKy.ngayBatDauDKHP).toLocaleDateString("vi-VN")}
                              </Badge>
                            </td>
                            <td className="px-6 py-4">
                              <Badge variant="secondary" className="text-xs">
                                {new Date(hocKy.ngayKetThucDKHP).toLocaleDateString("vi-VN")}
                              </Badge>
                            </td>
                            <td className="px-6 py-4">
                              <Badge variant="secondary" className="text-xs">
                                {new Date(hocKy.hanDongHocPhi).toLocaleDateString("vi-VN")}
                              </Badge>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleEdit(hocKy)}
                                  className="h-8 w-8 p-0"
                                >
                                  <Edit className="size-4 text-primary" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setDeletingHocKy(hocKy)}
                                  className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          /* Add/Edit View */
          <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <CardTitle className="text-xl flex items-center gap-2">
                {editingHocKy ? (
                  <>
                    <Edit className="size-5 text-primary" />
                    Chỉnh sửa học kỳ
                  </>
                ) : (
                  <>
                    <Plus className="size-5 text-primary" />
                    Thêm học kỳ mới
                  </>
                )}
              </CardTitle>
              <CardDescription>
                {editingHocKy 
                  ? `Cập nhật thông tin cho học kỳ: ${editingHocKy.maHocKy}`
                  : "Thêm học kỳ mới vào hệ thống"
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maHocKy">
                      Mã học kỳ <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="maHocKy"
                      className={cn(
                        "border-primary/20 focus-visible:ring-primary/30",
                        formErrors.maHocKy && "border-destructive"
                      )}
                      value={formData.maHocKy}
                      onChange={(e) => {
                        setFormData({ ...formData, maHocKy: e.target.value })
                        if (formErrors.maHocKy) {
                          setFormErrors(prev => {
                            const next = { ...prev }
                            delete next.maHocKy
                            return next
                          })
                        }
                      }}
                      disabled={!!editingHocKy}
                      placeholder="VD: HK1"
                    />
                    {formErrors.maHocKy && (
                      <p className="text-sm text-destructive">{formErrors.maHocKy}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tenHocKy">
                      Tên học kỳ <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="tenHocKy"
                      className={cn(
                        "border-primary/20 focus-visible:ring-primary/30",
                        formErrors.tenHocKy && "border-destructive"
                      )}
                      value={formData.tenHocKy}
                      onChange={(e) => {
                        setFormData({ ...formData, tenHocKy: e.target.value })
                        if (formErrors.tenHocKy) {
                          setFormErrors(prev => {
                            const next = { ...prev }
                            delete next.tenHocKy
                            return next
                          })
                        }
                      }}
                      placeholder="VD: Học kỳ 1"
                    />
                    {formErrors.tenHocKy && (
                      <p className="text-sm text-destructive">{formErrors.tenHocKy}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="namHoc">
                    Năm học <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="namHoc"
                    type="number"
                    min="2000"
                    className={cn(
                      "border-primary/20 focus-visible:ring-primary/30",
                      formErrors.namHoc && "border-destructive"
                    )}
                    value={formData.namHoc}
                    onChange={(e) => {
                      const value = e.target.value === "" ? "" : parseInt(e.target.value, 10)
                      setFormData({ ...formData, namHoc: value })
                      if (formErrors.namHoc) {
                        setFormErrors(prev => {
                          const next = { ...prev }
                          delete next.namHoc
                          return next
                        })
                      }
                    }}
                    placeholder="VD: 2024"
                  />
                  {formErrors.namHoc && (
                    <p className="text-sm text-destructive">{formErrors.namHoc}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Năm học phải {`>=`} 2000
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="ngayBatDauDKHP">
                      Ngày bắt đầu ĐKHP <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="ngayBatDauDKHP"
                      type="date"
                      className={cn(
                        "border-primary/20 focus-visible:ring-primary/30",
                        formErrors.ngayBatDauDKHP && "border-destructive"
                      )}
                      value={formData.ngayBatDauDKHP}
                      onChange={(e) => {
                        setFormData({ ...formData, ngayBatDauDKHP: e.target.value })
                        if (formErrors.ngayBatDauDKHP) {
                          setFormErrors(prev => {
                            const next = { ...prev }
                            delete next.ngayBatDauDKHP
                            return next
                          })
                        }
                      }}
                    />
                    {formErrors.ngayBatDauDKHP && (
                      <p className="text-sm text-destructive">{formErrors.ngayBatDauDKHP}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ngayKetThucDKHP">
                      Ngày kết thúc ĐKHP <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="ngayKetThucDKHP"
                      type="date"
                      className={cn(
                        "border-primary/20 focus-visible:ring-primary/30",
                        formErrors.ngayKetThucDKHP && "border-destructive"
                      )}
                      value={formData.ngayKetThucDKHP}
                      onChange={(e) => {
                        setFormData({ ...formData, ngayKetThucDKHP: e.target.value })
                        if (formErrors.ngayKetThucDKHP) {
                          setFormErrors(prev => {
                            const next = { ...prev }
                            delete next.ngayKetThucDKHP
                            return next
                          })
                        }
                      }}
                    />
                    {formErrors.ngayKetThucDKHP && (
                      <p className="text-sm text-destructive">{formErrors.ngayKetThucDKHP}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="hanDongHocPhi">
                    Hạn đóng học phí <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="hanDongHocPhi"
                    type="date"
                    className={cn(
                      "border-primary/20 focus-visible:ring-primary/30",
                      formErrors.hanDongHocPhi && "border-destructive"
                    )}
                    value={formData.hanDongHocPhi}
                    onChange={(e) => {
                      setFormData({ ...formData, hanDongHocPhi: e.target.value })
                      if (formErrors.hanDongHocPhi) {
                        setFormErrors(prev => {
                          const next = { ...prev }
                          delete next.hanDongHocPhi
                          return next
                        })
                      }
                    }}
                  />
                  {formErrors.hanDongHocPhi && (
                    <p className="text-sm text-destructive">{formErrors.hanDongHocPhi}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Tất cả các ngày phải có năm {`>=`} năm học
                  </p>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setFormData({
                        maHocKy: "",
                        tenHocKy: "",
                        namHoc: "",
                        ngayBatDauDKHP: "",
                        ngayKetThucDKHP: "",
                        hanDongHocPhi: "",
                      })
                      setEditingHocKy(null)
                      setActiveView("danh-sach")
                    }}
                    disabled={isSubmitting}
                  >
                    <X className="size-4 mr-1" />
                    Hủy
                  </Button>
                  <Button 
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-4 mr-1 animate-spin" />
                        Đang lưu...
                      </>
                    ) : (
                      <>
                        <Save className="size-4 mr-1" />
                        {editingHocKy ? "Cập nhật" : "Thêm mới"}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Delete Confirmation Dialog */}
        {deletingHocKy && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <Card className="w-full max-w-md mx-4 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  Bạn có chắc chắn muốn xóa học kỳ này?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-accent/50 p-4 rounded-lg mb-4">
                  <p className="font-medium">Mã học kỳ: {deletingHocKy.maHocKy}</p>
                  <p className="text-muted-foreground text-sm mt-1">
                    Tên học kỳ: {deletingHocKy.tenHocKy}
                  </p>
                  <p className="text-muted-foreground text-sm">
                    Năm học: {deletingHocKy.namHoc}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Hành động này không thể hoàn tác. Học kỳ sẽ bị xóa khỏi hệ thống.
                </p>
              </CardContent>
              <div className="flex justify-end gap-3 p-6 pt-0">
                <Button
                  variant="outline"
                  onClick={() => setDeletingHocKy(null)}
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

