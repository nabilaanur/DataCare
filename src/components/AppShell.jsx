import {
  BarChart3,
  CloudCheck,
  HelpCircle,
  History,
  Home,
  Loader2,
  Moon,
  Sun,
  Table2,
  UploadCloud,
  User,
} from 'lucide-react'
import DataCareLogo from './DataCareLogo'

function AppShell({
  activeView,
  onSelectView,
  onGoHome,
  hasActiveDataset,
  activeDatasetName,
  healthScore,
  historyCount,
  saveStatus,
  onManualSaveNow,
  onTriggerUpload,
  isDark,
  onToggleTheme,
  lang,
  onSelectLang,
  userProfile,
  onOpenProfile,
  onOpenGuide,
  children,
}) {
  const isEn = lang === 'en'

  const navItems = [
    {
      id: 'overview',
      label: isEn ? 'Overview' : 'Ringkasan',
      mobileLabel: isEn ? 'Overview' : 'Ringkasan',
      icon: Home,
    },
    {
      id: 'qc',
      label: isEn ? 'Clean Data' : 'Perbaiki Data',
      mobileLabel: isEn ? 'Table' : 'Tabel',
      icon: Table2,
      badge: hasActiveDataset && typeof healthScore === 'number' ? `${healthScore}%` : null,
    },
    {
      id: 'bi',
      label: 'Mini-BI',
      mobileLabel: 'Mini-BI',
      icon: BarChart3,
    },
    {
      id: 'history',
      label: isEn ? 'History' : 'Riwayat',
      mobileLabel: isEn ? 'History' : 'Riwayat',
      icon: History,
      badge: historyCount > 0 ? String(historyCount) : null,
    },
  ]

  const displayInitial = userProfile?.name
    ? userProfile.name.trim().charAt(0).toUpperCase()
    : ''

  return (
    <div className="dc-canvas flex min-h-dvh w-full max-w-full flex-col overflow-x-clip text-[#05080B] transition-colors duration-150 dark:text-white">
      {/* Top Header Bar: Pure Black in Dark Mode, frosted ice-white in Light Mode */}
      <header className="sticky top-0 z-30 w-full border-b border-black/8 bg-[#F4F9FC]/92 px-3 py-3 backdrop-blur-md transition-colors duration-150 dark:border-white/10 dark:bg-[#000000]/92 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3">
          {/* Left: Brand Mark */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              title={
                isEn
                  ? 'Return to initial dashboard to upload a new file'
                  : 'Kembali ke beranda awal untuk unggah file baru'
              }
              aria-label={
                isEn ? 'DataCare, return to home dashboard' : 'DataCare, kembali ke beranda awal'
              }
              className="group flex items-center gap-2.5 rounded-2xl py-0.5 pr-2 text-left transition-opacity hover:opacity-90"
            >
              <DataCareLogo className="h-10 w-10" />
              <div className="hidden min-w-0 sm:block">
                <p className="font-heading text-base leading-tight font-semibold tracking-tight text-[#05080B] dark:text-white">
                  Data<span className="text-[#00759E] dark:text-[#00B4F0]">Care</span>
                </p>
                <p className="truncate text-[11px] text-[#3F4954] dark:text-[#A1A8B0]">
                  {hasActiveDataset && activeDatasetName
                    ? activeDatasetName
                    : isEn
                      ? 'Local CSV & Excel QC'
                      : 'QC CSV & Excel Lokal'}
                </p>
              </div>
            </button>

            {/* Auto-Save Status Pill */}
            {hasActiveDataset && saveStatus !== 'idle' && (
              <button
                type="button"
                onClick={onManualSaveNow}
                title={
                  isEn
                    ? 'Save session to browser history now'
                    : 'Simpan sesi ke riwayat browser sekarang'
                }
                className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors xl:inline-flex ${
                  saveStatus === 'saving'
                    ? 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#1C1709] dark:text-[#FBBF24]'
                    : 'bg-[#E6F7FE] text-[#006D94] hover:bg-[#D2F0FD] dark:bg-[#16181C] dark:text-[#00B4F0]'
                }`}
              >
                {saveStatus === 'saving' ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    <span>{isEn ? 'Saving...' : 'Menyimpan...'}</span>
                  </>
                ) : (
                  <>
                    <CloudCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Saved locally' : 'Tersimpan'}</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Center: Floating Segmented Pill Navigation */}
          <nav
            aria-label={isEn ? 'Primary workspace navigation' : 'Navigasi utama workspace'}
            className="dc-pill-shell hidden items-center gap-1 rounded-full p-1.5 md:flex"
          >
            {navItems.map((item) => {
              const isActive = activeView === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour={item.id === 'history' ? 'nav-history' : undefined}
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#05080B] text-white dark:bg-white dark:text-[#05080B]'
                      : 'text-[#3F4954] hover:bg-[#EBF6FB] hover:text-[#05080B] dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? 'bg-[#00B4F0] text-[#05080B]'
                          : 'bg-[#E6F7FE] text-[#006D94] dark:bg-white/12 dark:text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right: Compact Utility Pill Cluster */}
          <div className="dc-pill-shell flex items-center gap-1 rounded-full p-1">
            {/* Language Switch */}
            <div
              role="group"
              aria-label={isEn ? 'Interface language' : 'Bahasa antarmuka'}
              className="flex items-center rounded-full bg-[#F1F5F8] p-0.5 dark:bg-[#000000]"
            >
              <button
                type="button"
                onClick={() => onSelectLang('id')}
                aria-pressed={lang === 'id'}
                className={`min-h-[34px] min-w-[34px] rounded-full px-2.5 text-xs font-semibold transition-colors ${
                  lang === 'id'
                    ? 'bg-[#05080B] text-white dark:bg-white dark:text-[#05080B]'
                    : 'text-[#3F4954] hover:text-[#05080B] dark:text-[#A1A8B0] dark:hover:text-white'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => onSelectLang('en')}
                aria-pressed={lang === 'en'}
                className={`min-h-[34px] min-w-[34px] rounded-full px-2.5 text-xs font-semibold transition-colors ${
                  lang === 'en'
                    ? 'bg-[#05080B] text-white dark:bg-white dark:text-[#05080B]'
                    : 'text-[#3F4954] hover:text-[#05080B] dark:text-[#A1A8B0] dark:hover:text-white'
                }`}
              >
                EN
              </button>
            </div>

            {/* Mobile-only Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                isDark
                  ? isEn
                    ? 'Switch to light mode'
                    : 'Pindah ke mode terang'
                  : isEn
                    ? 'Switch to dark mode'
                    : 'Pindah ke mode gelap'
              }
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#3F4954] transition-colors hover:bg-[#EBF6FB] hover:text-[#05080B] dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-white md:hidden"
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-[#00B4F0]" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4 text-[#00759E]" aria-hidden="true" />
              )}
            </button>

            {/* Interactive Guided Tour Trigger (?) */}
            <button
              type="button"
              onClick={onOpenGuide}
              aria-label={isEn ? 'Start interactive tour' : 'Mulai panduan interaktif'}
              title={isEn ? 'Interactive Tour' : 'Panduan Interaktif'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#3F4954] transition-colors hover:bg-[#EBF6FB] hover:text-[#00759E] dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-[#00B4F0]"
            >
              <HelpCircle className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>

            {/* Local Profile Avatar Button */}
            <button
              type="button"
              onClick={onOpenProfile}
              aria-label={
                userProfile?.name
                  ? `${isEn ? 'Edit local profile' : 'Edit profil lokal'}: ${userProfile.name}`
                  : isEn
                    ? 'Set local display name'
                    : 'Atur nama profil lokal'
              }
              title={
                userProfile?.name
                  ? `${userProfile.name}${userProfile.role ? ` (${userProfile.role})` : ''}`
                  : isEn
                    ? 'Local Profile'
                    : 'Profil Lokal'
              }
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold transition-colors ${
                displayInitial
                  ? 'bg-[#05080B] text-white hover:bg-[#0E1A24] dark:bg-[#00B4F0] dark:text-[#05080B]'
                  : 'bg-[#F1F5F8] text-[#05080B] hover:bg-[#E2EBF2] dark:bg-[#16181C] dark:text-white dark:hover:bg-[#22252B]'
              }`}
            >
              {displayInitial ? (
                <span>{displayInitial}</span>
              ) : (
                <User className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Layout Body */}
      <div className="mx-auto flex w-full max-w-[1380px] flex-1 gap-5 px-3 pt-4 pb-24 sm:px-6 sm:pt-6 md:pb-10 lg:gap-6 lg:px-8">
        {/* Slim Floating Left Icon Rail (Desktop only) */}
        <aside
          aria-label={isEn ? 'Quick workspace rail' : 'Pintasan workspace'}
          className="hidden shrink-0 flex-col items-center justify-between self-start md:sticky md:top-24 md:flex md:h-[calc(100dvh-7.5rem)]"
        >
          {/* Main Icon Stack */}
          <div className="dc-pill-shell flex flex-col items-center gap-1.5 rounded-full p-1.5">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = activeView === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour={item.id === 'history' ? 'nav-history' : undefined}
                  onClick={() => onSelectView(item.id)}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#05080B] text-white dark:bg-white dark:text-[#05080B]'
                      : 'text-[#3F4954] hover:bg-[#EBF6FB] hover:text-[#00759E] dark:text-[#A1A8B0] dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  {item.id === 'history' && historyCount > 0 && !isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full bg-[#00B4F0] ring-2 ring-white dark:ring-[#0D0E11]"
                    />
                  )}
                </button>
              )
            })}

            <div
              role="separator"
              className="my-0.5 h-px w-6 bg-black/10 dark:bg-white/15"
            />

            <button
              type="button"
              onClick={onTriggerUpload}
              aria-label={isEn ? 'Upload CSV or Excel file' : 'Unggah file CSV atau Excel'}
              title={isEn ? 'Upload CSV / Excel' : 'Unggah CSV / Excel'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#00B4F0] text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
            >
              <UploadCloud className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>

          {/* Bottom Vertical Theme Pill */}
          <div
            role="group"
            aria-label={isEn ? 'Theme mode' : 'Mode tema'}
            className="dc-pill-shell flex flex-col items-center gap-1 rounded-full p-1.5"
          >
            <button
              type="button"
              onClick={() => isDark && onToggleTheme()}
              aria-pressed={!isDark}
              aria-label={isEn ? 'Light mode' : 'Mode terang'}
              title={isEn ? 'Light mode' : 'Mode terang'}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                !isDark
                  ? 'bg-[#05080B] text-white'
                  : 'text-[#8E96A0] hover:bg-white/10 hover:text-white'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => !isDark && onToggleTheme()}
              aria-pressed={isDark}
              aria-label={isEn ? 'Dark mode' : 'Mode gelap'}
              title={isEn ? 'Dark mode' : 'Mode gelap'}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                isDark
                  ? 'bg-white text-[#05080B]'
                  : 'text-[#596470] hover:bg-[#EBF6FB] hover:text-[#05080B]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label={isEn ? 'Mobile navigation' : 'Navigasi mobile'}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-white/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-white/10 dark:bg-[#000000]/95 md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id
            return (
              <button
                key={item.id}
                type="button"
                data-tour={item.id === 'history' ? 'nav-history-mobile' : undefined}
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#05080B] text-white dark:bg-white dark:text-[#05080B]'
                    : 'text-[#3F4954] hover:bg-[#EBF6FB] dark:text-[#A1A8B0] dark:hover:bg-white/10'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="truncate">{item.mobileLabel}</span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

export default AppShell
