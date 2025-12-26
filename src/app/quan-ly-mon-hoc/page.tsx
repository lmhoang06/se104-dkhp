"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { 
  Search, 
  BookOpen,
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

type MonHoc = {
  maMonHoc: string
  tenMonHoc: string
  soTiet: number
  maLoaiMonHoc: string
  loaiMonHoc: LoaiMonHoc | null
}

type ViewType = "danh-sach" | "them-moi"
type SortOrder = "asc" | "desc"
type SortField = "maMonHoc" | "tenMonHoc"

// Form state type
type FormData = {
  maMonHoc: string
  tenMonHoc: string
  soTiet: number | ""
  maLoaiMonHoc: string
}

export default function QuanLyMonHocPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("danh-sach")
  const [editingCourse, setEditingCourse] = React.useState<MonHoc | null>(null)

  // List data state
  const [courses, setCourses] = React.useState<MonHoc[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  // Dropdown data state
  const [loaiMonHocList, setLoaiMonHocList] = React.useState<LoaiMonHoc[]>([])
  const [isLoadingDropdowns, setIsLoadingDropdowns] = React.useState(false)

  // Filter state
  const [filterMaMonHoc, setFilterMaMonHoc] = React.useState("")
  const [filterTenMonHoc, setFilterTenMonHoc] = React.useState("")
  const [filterMaLoaiMonHoc, setFilterMaLoaiMonHoc] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<SortField>("maMonHoc")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("asc")

  // Form state
  const [formData, setFormData] = React.useState<FormData>({
    maMonHoc: "",
    tenMonHoc: "",
    soTiet: "",
    maLoaiMonHoc: "",
  })
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({})

  // Delete confirmation state
  const [deletingCourse, setDeletingCourse] = React.useState<MonHoc | null>(null)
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

  // Fetch courses
  const fetchCourses = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/mon-hoc")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách môn học")
        return
      }

      const data = await response.json()
      setCourses(data.data ?? [])
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Fetch loaiMonHoc dropdown
  const fetchLoaiMonHoc = React.useCallback(async () => {
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/danh-sach-loai-mon-hoc")

      if (response.ok) {
        const data = await response.json()
        setLoaiMonHocList(data.data ?? [])
      }
    } catch {
      // Silently fail
    }
  }, [])

  // Fetch dropdowns for form
  const fetchDropdowns = React.useCallback(async () => {
    setIsLoadingDropdowns(true)
    await fetchLoaiMonHoc()
    setIsLoadingDropdowns(false)
  }, [fetchLoaiMonHoc])

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchCourses()
      fetchLoaiMonHoc()
    }
  }, [isAuthenticated, fetchCourses, fetchLoaiMonHoc])

  React.useEffect(() => {
    if (isAuthenticated && activeView === "them-moi") {
      fetchDropdowns()
    }
  }, [isAuthenticated, activeView, fetchDropdowns])

  // Filter and sort courses
  const filteredAndSortedCourses = React.useMemo(() => {
    let result = [...courses]

    // Apply filters
    if (filterMaMonHoc) {
      result = result.filter(c => 
        c.maMonHoc.toLowerCase().includes(filterMaMonHoc.toLowerCase())
      )
    }
    if (filterTenMonHoc) {
      result = result.filter(c => 
        c.tenMonHoc.toLowerCase().includes(filterTenMonHoc.toLowerCase())
      )
    }
    if (filterMaLoaiMonHoc) {
      result = result.filter(c => c.maLoaiMonHoc === filterMaLoaiMonHoc)
    }

    // Apply sorting
    result.sort((a, b) => {
      const aVal = a[sortField]
      const bVal = b[sortField]
      const compare = aVal.localeCompare(bVal)
      return sortOrder === "asc" ? compare : -compare
    })

    return result
  }, [courses, filterMaMonHoc, filterTenMonHoc, filterMaLoaiMonHoc, sortField, sortOrder])

  // Handle sort change
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  // Handle edit
  const handleEdit = (course: MonHoc) => {
    setEditingCourse(course)
    setFormData({
      maMonHoc: course.maMonHoc,
      tenMonHoc: course.tenMonHoc,
      soTiet: course.soTiet,
      maLoaiMonHoc: course.maLoaiMonHoc,
    })
    setFormErrors({})
    setActiveView("them-moi")
  }

  // Reset form
  const resetForm = () => {
    setFormData({
      maMonHoc: "",
      tenMonHoc: "",
      soTiet: "",
      maLoaiMonHoc: "",
    })
    setFormErrors({})
    setEditingCourse(null)
  }

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.maMonHoc.trim()) errors.maMonHoc = "Mã môn học là bắt buộc"
    if (!formData.tenMonHoc.trim()) errors.tenMonHoc = "Tên môn học là bắt buộc"
    if (formData.soTiet === "" || formData.soTiet <= 0) errors.soTiet = "Số tiết phải lớn hơn 0"
    if (!formData.maLoaiMonHoc) errors.maLoaiMonHoc = "Loại môn học là bắt buộc"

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
      
      if (editingCourse) {
        // Update existing course
        const response = await authenticatedFetch(`/api/mon-hoc/${encodeURIComponent(formData.maMonHoc)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenMonHoc: formData.tenMonHoc,
            soTiet: formData.soTiet,
            maLoaiMonHoc: formData.maLoaiMonHoc,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật môn học thất bại")
          return
        }

        toast.success("Cập nhật môn học thành công!")
      } else {
        // Create new course
        const response = await authenticatedFetch("/api/mon-hoc", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            maMonHoc: formData.maMonHoc,
            tenMonHoc: formData.tenMonHoc,
            soTiet: formData.soTiet,
            maLoaiMonHoc: formData.maLoaiMonHoc,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm môn học thất bại")
          return
        }

        toast.success("Thêm môn học thành công!")
      }

      // Refresh list and go back
      resetForm()
      setActiveView("danh-sach")
      fetchCourses()
    } catch {
      toast.error("Lỗi khi lưu thông tin môn học")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle delete
  const handleDelete = async () => {
    if (!deletingCourse) return

    setIsDeleting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/mon-hoc/${encodeURIComponent(deletingCourse.maMonHoc)}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa môn học thất bại")
        return
      }

      toast.success("Xóa môn học thành công!")
      setDeletingCourse(null)
      fetchCourses()
    } catch {
      toast.error("Lỗi khi xóa môn học")
    } finally {
      setIsDeleting(false)
    }
  }

  // Clear filters
  const clearFilters = () => {
    setFilterMaMonHoc("")
    setFilterTenMonHoc("")
    setFilterMaLoaiMonHoc("")
  }

  const hasFilters = filterMaMonHoc || filterTenMonHoc || filterMaLoaiMonHoc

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
              Quản lý môn học
            </h1>
            <p className="text-muted-foreground mt-1">
              Xem, thêm, chỉnh sửa và xóa thông tin môn học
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
              onClick={() => {
                setActiveView("them-moi")
                resetForm()
              }}
            >
              <Plus className="size-4 mr-2" />
              {editingCourse ? "Chỉnh sửa" : "Thêm mới"}
            </Button>
          </div>
        </div>

        {activeView === "danh-sach" ? (
          /* View 1: Course List */
          <Card className="shadow-sm border-primary/10 overflow-hidden">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <BookOpen className="size-5 text-primary" />
                      Danh sách môn học
                    </CardTitle>
                    <CardDescription>
                      Tổng cộng {filteredAndSortedCourses.length} môn học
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
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Mã môn học..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterMaMonHoc}
                      onChange={(e) => setFilterMaMonHoc(e.target.value)}
                    />
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      placeholder="Tên môn học..."
                      className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                      value={filterTenMonHoc}
                      onChange={(e) => setFilterTenMonHoc(e.target.value)}
                    />
                  </div>
                  <select
                    className="h-9 w-full rounded-md border border-primary/20 bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                    value={filterMaLoaiMonHoc}
                    onChange={(e) => setFilterMaLoaiMonHoc(e.target.value)}
                  >
                    <option value="">Tất cả loại môn học</option>
                    {loaiMonHocList.map((l) => (
                      <option key={l.maLoaiMonHoc} value={l.maLoaiMonHoc}>{l.tenLoaiMonHoc}</option>
                    ))}
                  </select>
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
                  <Button variant="outline" size="sm" onClick={fetchCourses}>
                    Thử lại
                  </Button>
                </div>
              ) : filteredAndSortedCourses.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-muted-foreground italic">
                    {hasFilters ? "Không tìm thấy môn học nào phù hợp" : "Chưa có môn học nào trong hệ thống"}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                      <tr>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("maMonHoc")}
                        >
                          <div className="flex items-center gap-1">
                            Mã môn học
                            <SortIcon field="maMonHoc" />
                          </div>
                        </th>
                        <th 
                          className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => handleSort("tenMonHoc")}
                        >
                          <div className="flex items-center gap-1">
                            Tên môn học
                            <SortIcon field="tenMonHoc" />
                          </div>
                        </th>
                        <th className="px-6 py-4 font-bold">Số tiết</th>
                        <th className="px-6 py-4 font-bold">Loại môn học</th>
                        <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredAndSortedCourses.map((course) => (
                        <tr key={course.maMonHoc} className="bg-card hover:bg-accent/20 transition-colors group">
                          <td className="px-6 py-4 font-mono font-bold text-primary">{course.maMonHoc}</td>
                          <td className="px-6 py-4 font-medium text-foreground">{course.tenMonHoc}</td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            <Badge variant="secondary" className="text-xs">
                              {course.soTiet} tiết
                            </Badge>
                          </td>
                          <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                            {course.loaiMonHoc?.tenLoaiMonHoc ?? "—"}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEdit(course)}
                                className="hover:bg-primary/10 hover:text-primary"
                              >
                                <Edit className="size-4 mr-1" />
                                Sửa
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDeletingCourse(course)}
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
          /* View 2: Add/Edit Course Form */
          <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
            <CardHeader className="pb-3 border-b border-border bg-accent/5">
              <CardTitle className="text-xl flex items-center gap-2">
                {editingCourse ? <Edit className="size-5 text-primary" /> : <Plus className="size-5 text-primary" />}
                {editingCourse ? "Chỉnh sửa môn học" : "Thêm môn học mới"}
              </CardTitle>
              <CardDescription>
                {editingCourse 
                  ? `Đang chỉnh sửa môn học: ${editingCourse.maMonHoc} - ${editingCourse.tenMonHoc}`
                  : "Điền thông tin để tạo môn học mới"
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoadingDropdowns ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="size-8 animate-spin text-primary/60" />
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Basic Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="maMonHoc">Mã môn học <span className="text-destructive">*</span></Label>
                      <Input
                        id="maMonHoc"
                        value={formData.maMonHoc}
                        onChange={(e) => setFormData(prev => ({ ...prev, maMonHoc: e.target.value }))}
                        disabled={!!editingCourse}
                        aria-invalid={Boolean(formErrors.maMonHoc)}
                        className="border-primary/30"
                        placeholder="VD: MH001"
                      />
                      {formErrors.maMonHoc && (
                        <p className="text-xs text-destructive">{formErrors.maMonHoc}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tenMonHoc">Tên môn học <span className="text-destructive">*</span></Label>
                      <Input
                        id="tenMonHoc"
                        value={formData.tenMonHoc}
                        onChange={(e) => setFormData(prev => ({ ...prev, tenMonHoc: e.target.value }))}
                        aria-invalid={Boolean(formErrors.tenMonHoc)}
                        className="border-primary/30"
                        placeholder="VD: Nhập môn lập trình"
                      />
                      {formErrors.tenMonHoc && (
                        <p className="text-xs text-destructive">{formErrors.tenMonHoc}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="soTiet">Số tiết <span className="text-destructive">*</span></Label>
                      <Input
                        id="soTiet"
                        type="number"
                        min="1"
                        value={formData.soTiet}
                        onChange={(e) => setFormData(prev => ({ ...prev, soTiet: e.target.value ? parseInt(e.target.value) : "" }))}
                        aria-invalid={Boolean(formErrors.soTiet)}
                        className="border-primary/30"
                        placeholder="VD: 45"
                      />
                      {formErrors.soTiet && (
                        <p className="text-xs text-destructive">{formErrors.soTiet}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="maLoaiMonHoc">Loại môn học <span className="text-destructive">*</span></Label>
                      <select
                        id="maLoaiMonHoc"
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive"
                        aria-invalid={Boolean(formErrors.maLoaiMonHoc)}
                        value={formData.maLoaiMonHoc}
                        onChange={(e) => setFormData(prev => ({ ...prev, maLoaiMonHoc: e.target.value }))}
                      >
                        <option value="">-- Chọn loại môn học --</option>
                        {loaiMonHocList.map((l) => (
                          <option key={l.maLoaiMonHoc} value={l.maLoaiMonHoc}>
                            {l.tenLoaiMonHoc}
                          </option>
                        ))}
                      </select>
                      {formErrors.maLoaiMonHoc && (
                        <p className="text-xs text-destructive">{formErrors.maLoaiMonHoc}</p>
                      )}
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
                          {editingCourse ? "Cập nhật" : "Thêm môn học"}
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        )}

        {/* Delete Confirmation Dialog */}
        {deletingCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <Card className="w-full max-w-md mx-4 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-5" />
                  Xác nhận xóa
                </CardTitle>
                <CardDescription>
                  Bạn có chắc chắn muốn xóa môn học này?
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-accent/50 p-4 rounded-lg mb-4">
                  <p className="font-medium">{deletingCourse.maMonHoc}</p>
                  <p className="text-muted-foreground text-sm">{deletingCourse.tenMonHoc}</p>
                </div>
                <p className="text-sm text-muted-foreground">
                  Hành động này không thể hoàn tác. Môn học sẽ bị xóa vĩnh viễn khỏi hệ thống.
                </p>
              </CardContent>
              <div className="flex justify-end gap-3 p-6 pt-0">
                <Button
                  variant="outline"
                  onClick={() => setDeletingCourse(null)}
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
                      Xóa môn học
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

