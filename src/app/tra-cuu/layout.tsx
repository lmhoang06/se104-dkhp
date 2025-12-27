"use client"

import * as React from "react"
import { usePathname } from "next/navigation"
import { FileText, Receipt } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function TraCuuLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()

  const isPhieuDangKy = pathname === "/tra-cuu/phieu-dang-ky-hoc-phan"
  const isPhieuThu = pathname === "/tra-cuu/phieu-thu-hoc-phi"

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                Tra cứu
              </h1>
              <p className="text-muted-foreground mt-1 text-sm">
                Tra cứu phiếu đăng ký học phần và phiếu thu học phí
              </p>
            </div>

            <div className="flex bg-muted p-1 rounded-lg">
              <Link href="/tra-cuu/phieu-dang-ky-hoc-phan">
                <Button 
                  variant={isPhieuDangKy ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "rounded-md px-4",
                    isPhieuDangKy && "bg-background shadow-sm text-primary font-semibold"
                  )}
                >
                  <FileText className="size-4 mr-2" />
                  Phiếu đăng ký học phần
                </Button>
              </Link>
              <Link href="/tra-cuu/phieu-thu-hoc-phi">
                <Button 
                  variant={isPhieuThu ? "secondary" : "ghost"}
                  size="sm"
                  className={cn(
                    "rounded-md px-4",
                    isPhieuThu && "bg-background shadow-sm text-primary font-semibold"
                  )}
                >
                  <Receipt className="size-4 mr-2" />
                  Phiếu thu học phí
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="flex-1">
        {children}
      </div>
    </div>
  )
}

