"use client"

import { useState } from "react"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import {
  Type,
  ImageIcon,
  Upload,
  ArrowLeft,
  RotateCcw,
  Download,
  Loader2,
  Code2,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/lib/language-context"
import { useOpenScad } from "@/lib/use-openscad"
import { useTextToScad } from "@/lib/use-text-to-scad"
import { StlViewer } from "@/components/stl-viewer"

type InputMode = "text" | "image"

export default function DesignToolPage() {
  const { t } = useLanguage()
  const [inputMode, setInputMode] = useState<InputMode>("text")
  const [advancedMode, setAdvancedMode] = useState(false)
  const [description, setDescription] = useState("")
  const [scadCode, setScadCode] = useState("")
  const [showCode, setShowCode] = useState(false)

  const { status: codeStatus, error: codeError, generate, reset: resetCode } = useTextToScad()
  const { status, error: renderError, stlBuffer, render, reset: resetRender } = useOpenScad()

  const isWritingCode = codeStatus === "generating"
  const isRenderingModel = status === "loading-engine" || status === "rendering"
  const isGenerating = isWritingCode || isRenderingModel
  const hasResult = status === "ready" && stlBuffer !== null
  const error = codeError || renderError

  const handleGenerate = async () => {
    if (advancedMode) {
      render(scadCode)
      return
    }
    const code = await generate(description)
    if (code) {
      setScadCode(code)
      setShowCode(true)
      render(code)
    }
  }

  const handleRerenderCode = () => {
    render(scadCode)
  }

  const handleReset = () => {
    setDescription("")
    setScadCode("")
    setShowCode(false)
    resetCode()
    resetRender()
  }

  const handleDownload = () => {
    if (!stlBuffer) return
    const blob = new Blob([stlBuffer], { type: "model/stl" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "model.stl"
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <main className="min-h-screen bg-background">
      <Navigation />

      <div className="mx-auto max-w-7xl px-6 pb-24 pt-32">
        {/* Page Header */}
        <div className="mb-12 text-center">
          <h1 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">
            {t("designTool.title")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
            {t("designTool.subtitle")}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="mb-8 flex justify-center">
          <div className="inline-flex rounded-lg border border-border bg-secondary p-1">
            <button
              onClick={() => setInputMode("text")}
              className={cn(
                "flex items-center gap-2 rounded-md px-6 py-2.5 text-sm font-medium transition-colors",
                inputMode === "text"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Type className="h-4 w-4" />
              {t("designTool.textTab")}
            </button>
            <button
              onClick={() => setInputMode("image")}
              className={cn(
                "flex items-center gap-2 rounded-md px-6 py-2.5 text-sm font-medium transition-colors",
                inputMode === "image"
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <ImageIcon className="h-4 w-4" />
              {t("designTool.imageTab")}
            </button>
          </div>
        </div>

        {/* Workspace Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Input Panel */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">
                {inputMode === "text" ? t("designTool.textTab") : t("designTool.imageTab")}
              </h2>
              {inputMode === "text" && (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Code2 className="h-3.5 w-3.5" />
                  {t("designTool.advancedToggle")}
                  <Switch
                    checked={advancedMode}
                    onCheckedChange={(checked) => {
                      setAdvancedMode(checked)
                      // Seed the code editor with whatever was last generated
                      // so switching modes doesn't lose the user's work.
                      if (checked) setShowCode(false)
                    }}
                  />
                </label>
              )}
            </div>

            {inputMode === "text" ? (
              <div className="space-y-4">
                {advancedMode ? (
                  <Textarea
                    placeholder={t("designTool.codePlaceholder")}
                    className="min-h-[200px] resize-none bg-secondary font-mono text-sm"
                    value={scadCode}
                    onChange={(e) => setScadCode(e.target.value)}
                  />
                ) : (
                  <Textarea
                    placeholder={t("designTool.textPlaceholder")}
                    className="min-h-[200px] resize-none bg-secondary text-sm"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                )}
                <div className="flex gap-3">
                  <Button
                    onClick={handleGenerate}
                    disabled={
                      (advancedMode ? !scadCode.trim() : !description.trim()) || isGenerating
                    }
                    className="flex-1 gap-2"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {isWritingCode
                          ? t("designTool.writingCode")
                          : t("designTool.generating")}
                      </>
                    ) : (
                      <>
                        {t("designTool.generate")}
                        <ArrowLeft className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={handleReset}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                </div>
                {error && <p className="whitespace-pre-wrap text-xs text-destructive">{error}</p>}

                {!advancedMode && scadCode && (
                  <div className="rounded-lg border border-border bg-secondary">
                    <button
                      type="button"
                      onClick={() => setShowCode((prev) => !prev)}
                      className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-foreground"
                    >
                      <span className="flex items-center gap-2">
                        <Code2 className="h-4 w-4" />
                        {t("designTool.generatedCode")}
                      </span>
                      {showCode ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                    {showCode && (
                      <div className="space-y-3 border-t border-border p-4">
                        <Textarea
                          className="min-h-[160px] resize-none bg-background font-mono text-xs"
                          value={scadCode}
                          onChange={(e) => setScadCode(e.target.value)}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-2"
                          onClick={handleRerenderCode}
                          disabled={!scadCode.trim() || isGenerating}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          {t("designTool.rerender")}
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-secondary transition-colors hover:border-accent/50 hover:bg-secondary/80">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
                    <Upload className="h-8 w-8 text-accent" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-foreground">
                    {t("designTool.upload")}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("designTool.uploadDesc")}
                  </p>
                </div>
                <Button disabled className="w-full gap-2">
                  {t("designTool.generate")}
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Preview Panel */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">
                {t("designTool.preview")}
              </h2>
              {hasResult && (
                <Button variant="outline" size="sm" className="gap-2" onClick={handleDownload}>
                  <Download className="h-4 w-4" />
                  {t("designTool.download")}
                </Button>
              )}
            </div>

            <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary">
              {isGenerating ? (
                <div className="flex flex-col items-center gap-4">
                  <Loader2 className="h-12 w-12 animate-spin text-accent" />
                  <p className="text-sm text-muted-foreground">
                    {isWritingCode ? t("designTool.writingCode") : t("designTool.generating")}
                  </p>
                </div>
              ) : hasResult && stlBuffer ? (
                <StlViewer stlBuffer={stlBuffer} className="h-full w-full" />
              ) : (
                <div className="flex flex-col items-center gap-2 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
                    <Type className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {t("designTool.preview")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tips Section */}
        <div className="mt-12 rounded-xl border border-border bg-card p-6">
          <h3 className="mb-4 font-semibold text-foreground">{t("designTool.tips.title")}</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-secondary p-4">
              <p className="text-sm text-muted-foreground">{t("designTool.tips.1")}</p>
            </div>
            <div className="rounded-lg bg-secondary p-4">
              <p className="text-sm text-muted-foreground">{t("designTool.tips.2")}</p>
            </div>
            <div className="rounded-lg bg-secondary p-4">
              <p className="text-sm text-muted-foreground">{t("designTool.tips.3")}</p>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </main>
  )
}
