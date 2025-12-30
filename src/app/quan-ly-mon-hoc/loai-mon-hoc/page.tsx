"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  Tag,
  Plus,
  Loader2, 
  AlertCircle,
  Edit,
  Trash2,
  ChevronUp,
  ChevronDown,
  X,
  Save,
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
type LoaiMonHoc = {
  maLoaiMonHoc: string
  tenLoaiMonHoc: string
  soTietMotTinChi: number
  giaMotTinChi: string
}

type ViewType = "danh-sach" | "them-moi"
type SortOrder = "asc" | "desc"
type SortField = "maLoaiMonHoc" | "tenLoaiMonHoc"

// Form state type
type FormData = {
  maLoaiMonHoc: string
  tenLoaiMonHoc: string
  soTietMotTinChi: number | ""
  giaMotTinChi: string
}

export default function QuanLyLoaiMonHocPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("danh-sach")
  const [editingLoaiMonHoc, setEditingLoaiMonHoc] = React.useState<LoaiMonHoc | null>(null)

  // List data state
  const [loaiMonHocList, setLoaiMonHocList] = React.useState<LoaiMonHoc[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  // Filter state
  const [filterMaLoaiMonHoc, setFilterMaLoaiMonHoc] = React.useState("")
  const [filterTenLoaiMonHoc, setFilterTenLoaiMonHoc] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<SortField>("maLoaiMonHoc")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("asc")

  // Form state
  const [formData, setFormData] = React.useState<FormData>({
    maLoaiMonHoc: "",
    tenLoaiMonHoc: "",
    soTietMotTinChi: "",
    giaMotTinChi: "",
  })
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({})

  // Delete confirmation state
  const [deletingLoaiMonHoc, setDeletingLoaiMonHoc] = React.useState<LoaiMonHoc | null>(null)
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

  // Fetch loaiMonHoc list
  const fetchLoaiMonHoc = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/loai-mon-hoc")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách loại môn học")
        return
      }

      const data = await response.json()
      setLoaiMonHocList(data.data ?? [])
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchLoaiMonHoc()
    }
  }, [isAuthenticated, fetchLoaiMonHoc])

  // Filter and sort loaiMonHoc
  const filteredAndSortedLoaiMonHoc = React.useMemo(() => {
    let result = [...loaiMonHocList]

    // Apply filters
    if (filterMaLoaiMonHoc) {
      result = result.filter(l => 
        l.maLoaiMonHoc.toLowerCase().includes(filterMaLoaiMonHoc.toLowerCase())
      )
    }
    if (filterTenLoaiMonHoc) {
      result = result.filter(l => 
        l.tenLoaiMonHoc.toLowerCase().includes(filterTenLoaiMonHoc.toLowerCase())
      )
    }

    // Apply sorting
    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      const compare = aVal.localeCompare(bVal)
      return sortOrder === "asc" ? compare : -compare
    })

    return result
  }, [loaiMonHocList, filterMaLoaiMonHoc, filterTenLoaiMonHoc, sortField, sortOrder])

  // Handle sort change
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  // Parse PostgreSQL MONEY format to plain number string for form input
  const parseMoneyForInput = (value: string): string => {
    // Remove $, commas, and other non-numeric characters except dots
    return String(value).replace(/[^0-9.]/g, "")
  }

  // Handle edit
  const handleEdit = (loaiMonHoc: LoaiMonHoc) => {
    setEditingLoaiMonHoc(loaiMonHoc)
    setFormData({
      maLoaiMonHoc: loaiMonHoc.maLoaiMonHoc,
      tenLoaiMonHoc: loaiMonHoc.tenLoaiMonHoc,
      soTietMotTinChi: loaiMonHoc.soTietMotTinChi,
      giaMotTinChi: parseMoneyForInput(loaiMonHoc.giaMotTinChi),
    })
    setFormErrors({})
    setActiveView("them-moi")
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      maLoaiMonHoc: "",
      tenLoaiMonHoc: "",
      soTietMotTinChi: "",
      giaMotTinChi: "",
    })
    setFormErrors({})
    setEditingLoaiMonHoc(null)
  }

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.maLoaiMonHoc.trim()) errors.maLoaiMonHoc = "Mã loại môn học là bắt buộc"
    if (!formData.tenLoaiMonHoc.trim()) errors.tenLoaiMonHoc = "Tên loại môn học là bắt buộc"
    if (formData.soTietMotTinChi === "" || formData.soTietMotTinChi <= 0) errors.soTietMotTinChi = "Số tiết một tín chỉ phải lớn hơn 0"
    if (!formData.giaMotTinChi.trim()) {
      errors.giaMotTinChi = "Giá một tín chỉ là bắt buộc"
    } else {
      const giaNum = parseFloat(formData.giaMotTinChi)
      if (isNaN(giaNum) || giaNum < 0) {
        errors.giaMotTinChi = "Giá một tín chỉ phải là số dương"
      }
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Handle form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingLoaiMonHoc) {
        // Update existing loaiMonHoc
        const response = await authenticatedFetch(`/api/loai-mon-hoc/${encodeURIComponent(formData.maLoaiMonHoc)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenLoaiMonHoc: formData.tenLoaiMonHoc,
            soTietMotTinChi: formData.soTietMotTinChi,
            giaMotTinChi: formData.giaMotTinChi,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật loại môn học thất bại")
          return
        }

        toast.success("Cập nhật loại môn học thành công!")
      } else {
        // Create new loaiMonHoc
        const response = await authenticatedFetch("/api/loai-mon-hoc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            maLoaiMonHoc: formData.maLoaiMonHoc,
            tenLoaiMonHoc: formData.tenLoaiMonHoc,
            soTietMotTinChi: formData.soTietMotTinChi,
            giaMotTinChi: formData.giaMotTinChi,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm loại môn học thất bại")
          return
        }

        toast.success("Thêm loại môn học thành công!")
      }

      // Refresh list and go back
      resetForm()
      setActiveView("danh-sach")
      fetchLoaiMonHoc()
    } catch {
      toast.error("Lỗi khi lưu thông tin loại môn học")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deletingLoaiMonHoc) return

    setIsDeleting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/loai-mon-hoc/${encodeURIComponent(deletingLoaiMonHoc.maLoaiMonHoc)}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa loại môn học thất bại")
        return
      }

      toast.success("Xóa loại môn học thành công!")
      setDeletingLoaiMonHoc(null)
      fetchLoaiMonHoc()
    } catch {
      toast.error("Lỗi khi xóa loại môn học")
    } finally {
      setIsDeleting(false)
    }
  }

  // Clear filters
  const clearFilters = () => {
    setFilterMaLoaiMonHoc("")
    setFilterTenLoaiMonHoc("")
  }

  const hasFilters = filterMaLoaiMonHoc || filterTenLoaiMonHoc

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  // Format currency - parse PostgreSQL MONEY type format ($27,000.00) and format as VND
  const formatCurrency = (value: string): string => {
    // Parse PostgreSQL MONEY format: remove $, commas, and extract numeric value
    const numStr = String(value).replace(/[^0-9.-]+/g, "")
    const num = parseFloat(numStr)
    if (isNaN(num)) return value
    return new Intl.NumberFormat('vi-VN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num) + ' ₫'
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
    <div className="p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Loại môn học
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem, thêm, chỉnh sửa và xóa thông tin loại môn học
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
                resetForm()
              }}
            >
              <Tag className="size-4 mr-2" />
              Danh sách
            </Button>
            <Button 
              variant={activeView === "them-moi" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "them-moi" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("them-moi")
                resetForm()
              }}
            >
              <Plus className="size-4 mr-2" />
              {editingLoaiMonHoc ? "Chỉnh sửa" : "Thêm mới"}
            </Button>
          </div>
        </div>

        {activeView === "danh-sach" ? (
          /* View 1: LoaiMonHoc List */
          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <Tag className="size-5 text-primary" />
                      Danh sách loại môn học
                    </CardTitle>
                    <CardDescription>
                      Tổng cộng {filteredAndSortedLoaiMonHoc.length} loại môn học
                    </CardDescription>
                  </div>
                  {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      <X className="size-4 mr-1" />
                      Xóa bộ lọc
                    </Button>
                  )}
                </div>
                
                {/* Filters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Mã loại môn học..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterMaLoaiMonHoc}
                      onChange={(e) => setFilterMaLoaiMonHoc(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Tên loại môn học..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterTenLoaiMonHoc}
                      onChange={(e) => setFilterTenLoaiMonHoc(e.target.value)}
                    />
                  </div>
                </div>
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
                  <Button variant="outline" size="sm" onClick={fetchLoaiMonHoc}>
                    Thử lại
                  </Button>
                </div>
              ) : filteredAndSortedLoaiMonHoc.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-muted-foreground italic">
                    {hasFilters ? "Không tìm thấy loại môn học nào phù hợp" : "Chưa có loại môn học nào trong hệ thống"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                      <tr>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("maLoaiMonHoc")}
                        >
                          <div className="flex items-center gap-1">
                            Mã loại môn học
                            <SortIcon field="maLoaiMonHoc" />
                          </div>
                        </th>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("tenLoaiMonHoc")}
                        >
                          <div className="flex items-center gap-1">
                            Tên loại môn học
                            <SortIcon field="tenLoaiMonHoc" />
                          </div>
                        </th>
                        <th className="px-6 py-4 font-bold">Số tiết một tín chỉ</th>
                        <th className="px-6 py-4 font-bold">Giá một tín chỉ</th>
                        <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredAndSortedLoaiMonHoc.map((loaiMonHoc) => (
                        <tr key={loaiMonHoc.maLoaiMonHoc} className="bg-card hover:bg-accent/20 transition-colors group">
                          <td className="px-6 py-4 font-mono font-bold text-primary">{loaiMonHoc.maLoaiMonHoc}</td>
                          <td className="px-6 py-4 font-medium text-foreground">{loaiMonHoc.tenLoaiMonHoc}</td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            <Badge variant="secondary" className="text-xs">
                              {loaiMonHoc.soTietMotTinChi} tiết
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            {formatCurrency(loaiMonHoc.giaMotTinChi)}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(loaiMonHoc)}
                                className="hover:bg-primary/10 hover:text-primary"
                              >
                                <Edit className="size-4 mr-1" />
                                Sửa
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingLoaiMonHoc(loaiMonHoc)}
                                className="hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-4 mr-1" />
                                Xóa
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
        ) : (
          /* View 2: Add/Edit LoaiMonHoc Form */
          <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <CardTitle className="text-xl flex items-center gap-2">
                {editingLoaiMonHoc ? <Edit className="size-5 text-primary" /> : <Plus className="size-5 text-primary" />}
                {editingLoaiMonHoc ? "Chỉnh sửa loại môn học" : "Thêm loại môn học mới"}
              </CardTitle>
              <CardDescription>
                {editingLoaiMonHoc 
                  ? `Đang chỉnh sửa loại môn học: ${editingLoaiMonHoc.maLoaiMonHoc} - ${editingLoaiMonHoc.tenLoaiMonHoc}`
                  : "Điền thông tin để tạo loại môn học mới"
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maLoaiMonHoc">Mã loại môn học <span className="text-destructive">*</span></Label>
                    <Input
                      id="maLoaiMonHoc"
                      value={formData.maLoaiMonHoc}
                      onChange={(e) => setFormData(prev => ({ ...prev, maLoaiMonHoc: e.target.value }))}
                      disabled={!!editingLoaiMonHoc}
                      aria-invalid={Boolean(formErrors.maLoaiMonHoc)}
                      className="border-primary/30"
                      placeholder="VD: LMH001"
                    />
                    {formErrors.maLoaiMonHoc && (
                      <p className="text-xs text-destructive">{formErrors.maLoaiMonHoc}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="tenLoaiMonHoc">Tên loại môn học <span className="text-destructive">*</span></Label>
                    <Input
                      id="tenLoaiMonHoc"
                      value={formData.tenLoaiMonHoc}
                      onChange={(e) => setFormData(prev => ({ ...prev, tenLoaiMonHoc: e.target.value }))}
                      aria-invalid={Boolean(formErrors.tenLoaiMonHoc)}
                      className="border-primary/30"
                      placeholder="VD: Lý thuyết"
                    />
                    {formErrors.tenLoaiMonHoc && (
                      <p className="text-xs text-destructive">{formErrors.tenLoaiMonHoc}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="soTietMotTinChi">Số tiết một tín chỉ <span className="text-destructive">*</span></Label>
                    <Input
                      id="soTietMotTinChi"
                      type="number"
                      min="1"
                      value={formData.soTietMotTinChi}
                      onChange={(e) => setFormData(prev => ({ ...prev, soTietMotTinChi: e.target.value ? parseInt(e.target.value) : "" }))}
                      aria-invalid={Boolean(formErrors.soTietMotTinChi)}
                      className="border-primary/30"
                      placeholder="VD: 15"
                    />
                    {formErrors.soTietMotTinChi && (
                      <p className="text-xs text-destructive">{formErrors.soTietMotTinChi}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="giaMotTinChi">Giá một tín chỉ <span className="text-destructive">*</span></Label>
                    <Input
                      id="giaMotTinChi"
                      type="text"
                      value={formData.giaMotTinChi}
                      onChange={(e) => {
                        const value = e.target.value.replace(/[^0-9.]/g, '')
                        setFormData(prev => ({ ...prev, giaMotTinChi: value }))
                      }}
                      aria-invalid={Boolean(formErrors.giaMotTinChi)}
                      className="border-primary/30"
                      placeholder="VD: 500000"
                    />
                    {formErrors.giaMotTinChi && (
                      <p className="text-xs text-destructive">{formErrors.giaMotTinChi}</p>
                    )}
                    <p className="text-xs text-muted-foreground">Nhập số tiền (không có dấu phẩy hoặc ký tự đặc biệt)</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetForm()
                      setActiveView("danh-sach")
                    }}
                    disabled={isSubmitting}
                  >
                    <X className="size-4 mr-1" />
                    Hủy
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="size-4 mr-1 animate-spin" />
                        Đang lưu...
                      </>
                    ) : (
                      <>
                        <Save className="size-4 mr-1" />
                        {editingLoaiMonHoc ? "Cập nhật" : "Thêm loại môn học"}
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Delete Confirmation Dialog */}
        {deletingLoaiMonHoc && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <Card className="w-full max-w-md mx-4 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  Bạn có chắc chắn muốn xóa loại môn học này?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-accent/50 p-4 rounded-lg mb-4">
                  <p className="font-medium">{deletingLoaiMonHoc.maLoaiMonHoc}</p>
                  <p className="text-muted-foreground text-sm">{deletingLoaiMonHoc.tenLoaiMonHoc}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Hành động này không thể hoàn tác. Loại môn học sẽ bị xóa vĩnh viễn khỏi hệ thống.
                </p>
                <p className="text-sm text-destructive mt-2 font-medium">
                  Lưu ý: Không thể xóa loại môn học nếu đang có môn học sử dụng loại này.
                </p>
              </CardContent>
              <div className="flex justify-end gap-3 p-6 pt-0">
                <Button
                  variant="outline"
                  onClick={() => setDeletingLoaiMonHoc(null)}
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
                      Xóa loại môn học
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

