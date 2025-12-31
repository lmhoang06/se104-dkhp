"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  Building2,
  GraduationCap,
  BookOpen,
  Loader2, 
} from "lucide-react"

import {
  setRouter,
  getClientAuthService,
} from "@/lib/auth/client"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import QuanLyKhoa from "./components/QuanLyKhoa"
import QuanLyNganh from "./components/QuanLyNganh"
import QuanLyChuongTrinhHoc from "./components/QuanLyChuongTrinhHoc"

type ViewType = "khoa" | "nganh" | "chuong-trinh-hoc"

export default function QuanLyKhoaNganhPage() {
  const router = useRouter()

  // Auth state
  const [isAuthChecking, setIsAuthChecking] = React.useState(true)
  const [isAuthenticated, setIsAuthenticated] = React.useState(false)

  // View state
  const [activeView, setActiveView] = React.useState<ViewType>("khoa")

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
              Quản lý khoa ngành
            </h1>
            <p className="text-muted-foreground mt-1">
              Quản lý khoa, ngành và chương trình học
            </p>
          </div>

          <div className="flex bg-muted p-1 rounded-lg self-start">
            <Button 
              variant={activeView === "khoa" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "khoa" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("khoa")
              }}
            >
              <Building2 className="size-4 mr-2" />
              Khoa
            </Button>
            <Button 
              variant={activeView === "nganh" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "nganh" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("nganh")
              }}
            >
              <GraduationCap className="size-4 mr-2" />
              Ngành
            </Button>
            <Button 
              variant={activeView === "chuong-trinh-hoc" ? "secondary" : "ghost"}
              size="sm"
              className={cn(
                "rounded-md px-4",
                activeView === "chuong-trinh-hoc" && "bg-background shadow-sm text-primary font-semibold"
              )}
              onClick={() => {
                setActiveView("chuong-trinh-hoc")
              }}
            >
              <BookOpen className="size-4 mr-2" />
              Chương trình học
            </Button>
          </div>
        </div>

        {activeView === "khoa" ? (
          <QuanLyKhoa />
        ) : activeView === "nganh" ? (
          <QuanLyNganh />
        ) : activeView === "chuong-trinh-hoc" ? (
          <QuanLyChuongTrinhHoc />
        ) : null}
      </div>
    </div>
  )
}

