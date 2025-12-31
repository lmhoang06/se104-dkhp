"use client"

import * as React from "react"
import { toast } from "sonner"
import { 
  Search, 
  GraduationCap,
  Loader2, 
  AlertCircle,
  Edit,
  ChevronUp,
  ChevronDown,
  X,
  Save,
  Trash2,
  Plus,
} from "lucide-react"

import { getAuthenticatedFetch } from "@/lib/auth/client"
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

// Types
type Khoa = {
  maKhoa: string
  tenKhoa: string
}

type Nganh = {
  maNganh: string
  tenNganh: string
  maKhoa: string
  khoa: {
    maKhoa: string
    tenKhoa: string
  } | null
}

type SortOrder = "asc" | "desc"
type NganhSortField = "maNganh" | "tenNganh" | "maKhoa"

type NganhFormData = {
  maNganh: string
  maKhoa: string
  tenNganh: string
}

export default function QuanLyNganh() {
  // List data state
  const [nganhList, setNganhList] = React.useState<Nganh[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [editingNganh, setEditingNganh] = React.useState<Nganh | null>(null)
  const [formData, setFormData] = React.useState<NganhFormData>({
    maNganh: "",
    maKhoa: "",
    tenNganh: "",
  })
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [formErrors, setFormErrors] = React.useState<Record<string, string>>({})
  const [deletingNganh, setDeletingNganh] = React.useState<Nganh | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Dropdown data state
  const [khoaList, setKhoaList] = React.useState<Khoa[]>([])
  const [isLoadingKhoa, setIsLoadingKhoa] = React.useState(false)

  // Filter state
  const [filterMaNganh, setFilterMaNganh] = React.useState("")
  const [filterTenNganh, setFilterTenNganh] = React.useState("")
  const [filterMaKhoa, setFilterMaKhoa] = React.useState("")

  // Sort state
  const [sortField, setSortField] = React.useState<NganhSortField>("maNganh")
  const [sortOrder, setSortOrder] = React.useState<SortOrder>("asc")

  // Fetch Nganh list
  const fetchNganhList = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/quan-ly-nganh")

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        setError(data?.message ?? "Không thể tải danh sách ngành")
        return
      }

      const data = await response.json()
      setNganhList(data.data ?? [])
    } catch {
      setError("Không thể kết nối máy chủ")
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Fetch Khoa list for dropdown
  const fetchKhoaList = React.useCallback(async () => {
    setIsLoadingKhoa(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch("/api/quan-ly-khoa")

      if (response.ok) {
        const data = await response.json()
        setKhoaList(data.data ?? [])
      }
    } catch {
      // Silently fail
    } finally {
      setIsLoadingKhoa(false)
    }
  }, [])

  React.useEffect(() => {
    fetchNganhList()
    fetchKhoaList()
  }, [fetchNganhList, fetchKhoaList])

  // Handlers
  const handleSort = (field: NganhSortField) => {
    if (sortField === field) {
      setSortOrder(prev => prev === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortOrder("asc")
    }
  }

  const resetForm = () => {
    setFormData({
      maNganh: "",
      maKhoa: "",
      tenNganh: "",
    })
    setFormErrors({})
    setEditingNganh(null)
  }

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {}

    if (!formData.maNganh.trim()) errors.maNganh = "Mã ngành là bắt buộc"
    if (!formData.maKhoa.trim()) errors.maKhoa = "Khoa là bắt buộc"
    if (!formData.tenNganh.trim()) errors.tenNganh = "Tên ngành là bắt buộc"

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleEdit = (nganh: Nganh) => {
    setEditingNganh(nganh)
    setFormData({
      maNganh: nganh.maNganh,
      maKhoa: nganh.maKhoa,
      tenNganh: nganh.tenNganh,
    })
    setFormErrors({})
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) return

    setIsSubmitting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      
      if (editingNganh) {
        // Update existing Nganh
        const response = await authenticatedFetch(`/api/quan-ly-nganh?maNganh=${encodeURIComponent(formData.maNganh)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            maKhoa: formData.maKhoa,
            tenNganh: formData.tenNganh,
          }),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Cập nhật ngành thất bại")
          return
        }

        toast.success("Cập nhật ngành thành công!")
      } else {
        // Create new Nganh
        const response = await authenticatedFetch("/api/quan-ly-nganh", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        })

        const data = await response.json().catch(() => null)
        if (!response.ok) {
          toast.error(data?.message ?? "Thêm ngành thất bại")
          return
        }

        toast.success("Thêm ngành thành công!")
      }

      // Refresh list
      resetForm()
      fetchNganhList()
    } catch {
      toast.error("Lỗi khi lưu thông tin ngành")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (nganh: Nganh) => {
    setIsDeleting(true)
    try {
      const authenticatedFetch = getAuthenticatedFetch()
      const response = await authenticatedFetch(`/api/quan-ly-nganh?maNganh=${encodeURIComponent(nganh.maNganh)}`, {
        method: "DELETE",
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.message ?? "Xóa ngành thất bại")
        return
      }

      toast.success("Xóa ngành thành công!")
      setDeletingNganh(null)
      fetchNganhList()
    } catch {
      toast.error("Lỗi khi xóa ngành")
    } finally {
      setIsDeleting(false)
    }
  }

  const clearFilters = () => {
    setFilterMaNganh("")
    setFilterTenNganh("")
    setFilterMaKhoa("")
  }

  // Filter and sort Nganh list
  const filteredAndSortedList = React.useMemo(() => {
    const filtered = nganhList.filter((n) => {
      if (filterMaNganh && !n.maNganh.toLowerCase().includes(filterMaNganh.toLowerCase())) {
        return false
      }
      if (filterTenNganh && !n.tenNganh.toLowerCase().includes(filterTenNganh.toLowerCase())) {
        return false
      }
      if (filterMaKhoa && n.maKhoa !== filterMaKhoa) {
        return false
      }
      return true
    })

    filtered.sort((a, b) => {
      let comparison = 0
      switch (sortField) {
        case "maNganh":
          comparison = a.maNganh.localeCompare(b.maNganh)
          break
        case "tenNganh":
          comparison = a.tenNganh.localeCompare(b.tenNganh)
          break
        case "maKhoa":
          comparison = a.maKhoa.localeCompare(b.maKhoa)
          break
      }
      return sortOrder === "asc" ? comparison : -comparison
    })

    return filtered
  }, [nganhList, filterMaNganh, filterTenNganh, filterMaKhoa, sortField, sortOrder])

  const hasFilters = filterMaNganh || filterTenNganh || filterMaKhoa

  const SortIcon = ({ field }: { field: NganhSortField }) => {
    if (sortField !== field) return null
    return sortOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />
  }

  return (
    <>
      {editingNganh === null ? (
        /* Nganh List View */
        <Card className="shadow-sm border-primary/10 overflow-hidden">
          <CardHeader className="pb-3 border-b border-border bg-accent/5">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-xl flex items-center gap-2">
                    <GraduationCap className="size-5 text-primary" />
                    Quản lý ngành
                  </CardTitle>
                  <CardDescription>
                    Tổng cộng {nganhList.length} ngành
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  {hasFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters}>
                      <X className="size-4 mr-1" />
                      Xóa bộ lọc
                    </Button>
                  )}
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => {
                      resetForm()
                      setEditingNganh({ maNganh: "", tenNganh: "", maKhoa: "", khoa: null })
                    }}
                  >
                    <Plus className="size-4 mr-1" />
                    Thêm mới
                  </Button>
                </div>
              </div>
              
              {/* Filters */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Mã ngành..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={filterMaNganh}
                    onChange={(e) => setFilterMaNganh(e.target.value)}
                  />
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Tên ngành..."
                    className="pl-9 border-primary/20 focus-visible:ring-primary/30"
                    value={filterTenNganh}
                    onChange={(e) => setFilterTenNganh(e.target.value)}
                  />
                </div>
                <select
                  className="h-9 w-full rounded-md border border-primary/20 bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  value={filterMaKhoa}
                  onChange={(e) => setFilterMaKhoa(e.target.value)}
                >
                  <option value="">Tất cả khoa</option>
                  {khoaList.map((k) => (
                    <option key={k.maKhoa} value={k.maKhoa}>{k.tenKhoa}</option>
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
                <Button variant="outline" size="sm" onClick={fetchNganhList}>
                  Thử lại
                </Button>
              </div>
            ) : filteredAndSortedList.length === 0 ? (
              <div className="py-20 text-center">
                <p className="text-muted-foreground italic">
                  {hasFilters ? "Không tìm thấy ngành nào phù hợp" : "Chưa có ngành nào trong hệ thống"}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-accent/10 border-b border-border">
                    <tr>
                      <th 
                        className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                        onClick={() => handleSort("maNganh")}
                      >
                        <div className="flex items-center gap-1">
                          Mã ngành
                          <SortIcon field="maNganh" />
                        </div>
                      </th>
                      <th 
                        className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                        onClick={() => handleSort("tenNganh")}
                      >
                        <div className="flex items-center gap-1">
                          Tên ngành
                          <SortIcon field="tenNganh" />
                        </div>
                      </th>
                      <th 
                        className="px-6 py-4 font-bold cursor-pointer hover:bg-accent/20 transition-colors"
                        onClick={() => handleSort("maKhoa")}
                      >
                        <div className="flex items-center gap-1">
                          Khoa
                          <SortIcon field="maKhoa" />
                        </div>
                      </th>
                      <th className="px-6 py-4 font-bold text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredAndSortedList.map((nganh) => (
                      <tr key={nganh.maNganh} className="bg-card hover:bg-accent/20 transition-colors group">
                        <td className="px-6 py-4 font-mono font-bold text-primary">{nganh.maNganh}</td>
                        <td className="px-6 py-4 font-medium text-foreground">{nganh.tenNganh}</td>
                        <td className="px-6 py-4 text-muted-foreground group-hover:text-foreground">
                          {nganh.khoa?.tenKhoa ?? "—"}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex justify-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(nganh)}
                              className="hover:bg-primary/10 hover:text-primary"
                            >
                              <Edit className="size-4 mr-1" />
                              Sửa
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeletingNganh(nganh)}
                              className="hover:bg-destructive/10 hover:text-destructive"
                              disabled={isDeleting}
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
        /* Nganh Add/Edit Form */
        <Card className="shadow-sm border-primary/10 max-w-3xl mx-auto">
          <CardHeader className="pb-3 border-b border-border bg-accent/5">
            <CardTitle className="text-xl flex items-center gap-2">
              {editingNganh && editingNganh.maNganh && editingNganh.maNganh !== "" ? <Edit className="size-5 text-primary" /> : <GraduationCap className="size-5 text-primary" />}
              {editingNganh && editingNganh.maNganh && editingNganh.maNganh !== "" ? "Chỉnh sửa ngành" : "Thêm ngành mới"}
            </CardTitle>
            <CardDescription>
              {editingNganh && editingNganh.maNganh && editingNganh.maNganh !== ""
                ? `Đang chỉnh sửa ngành: ${editingNganh.maNganh} - ${editingNganh.tenNganh}`
                : "Điền thông tin để tạo ngành mới"
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {isLoadingKhoa ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="size-8 animate-spin text-primary/60" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maNganh">Mã ngành <span className="text-destructive">*</span></Label>
                    <Input
                      id="maNganh"
                      value={formData.maNganh}
                      onChange={(e) => setFormData(prev => ({ ...prev, maNganh: e.target.value }))}
                      disabled={!!(editingNganh && editingNganh.maNganh && editingNganh.maNganh !== "")}
                      aria-invalid={Boolean(formErrors.maNganh)}
                      className="border-primary/30"
                      placeholder="VD: NG001"
                    />
                    {formErrors.maNganh && (
                      <p className="text-xs text-destructive">{formErrors.maNganh}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maKhoa">Khoa <span className="text-destructive">*</span></Label>
                    <select
                      id="maKhoa"
                      className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive"
                      aria-invalid={Boolean(formErrors.maKhoa)}
                      value={formData.maKhoa}
                      onChange={(e) => setFormData(prev => ({ ...prev, maKhoa: e.target.value }))}
                    >
                      <option value="">-- Chọn khoa --</option>
                      {khoaList.map((k) => (
                        <option key={k.maKhoa} value={k.maKhoa}>
                          {k.tenKhoa}
                        </option>
                      ))}
                    </select>
                    {formErrors.maKhoa && (
                      <p className="text-xs text-destructive">{formErrors.maKhoa}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tenNganh">Tên ngành <span className="text-destructive">*</span></Label>
                  <Input
                    id="tenNganh"
                    value={formData.tenNganh}
                    onChange={(e) => setFormData(prev => ({ ...prev, tenNganh: e.target.value }))}
                    aria-invalid={Boolean(formErrors.tenNganh)}
                    className="border-primary/30"
                    placeholder="VD: Công nghệ thông tin"
                  />
                  {formErrors.tenNganh && (
                    <p className="text-xs text-destructive">{formErrors.tenNganh}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      resetForm()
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
                        {editingNganh && editingNganh.maNganh && editingNganh.maNganh !== "" ? "Cập nhật" : "Thêm ngành"}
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
      {deletingNganh && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="max-w-md w-full mx-4">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 text-destructive">
                <AlertCircle className="size-5" />
                Xác nhận xóa
              </CardTitle>
              <CardDescription>
                Bạn có chắc chắn muốn xóa ngành &quot;{deletingNganh.tenNganh}&quot; (Mã: {deletingNganh.maNganh})?
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Hành động này không thể hoàn tác. Nếu ngành đang được sử dụng bởi sinh viên hoặc chương trình học, bạn sẽ không thể xóa.
              </p>
              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => setDeletingNganh(null)}
                  disabled={isDeleting}
                >
                  Hủy
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleDelete(deletingNganh)}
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
            </CardContent>
          </Card>
        </div>
      )}
    </>
  )
}

