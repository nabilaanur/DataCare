import { useId, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User,
} from 'lucide-react'
import DataCareLogo from './DataCareLogo'
import { loginLocalUser, registerLocalUser } from '../utils/localAuth'

function AuthPage({
  isDark,
  lang,
  t,
  onToggleTheme,
  onSelectLang,
  onAuthSuccess,
  onStartDemo,
}) {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorKey, setErrorKey] = useState(null)

  const nameId = useId()
  const emailId = useId()
  const passwordId = useId()

  const copy = t.auth
  const isRegister = mode === 'register'

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setErrorKey(null)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    setErrorKey(null)

    const result = isRegister
      ? registerLocalUser({ name, email, password })
      : loginLocalUser({ email, password })

    if (result.errorKey) {
      setErrorKey(result.errorKey)
      return
    }

    onAuthSuccess(result.session)
  }

  return (
    <div className="grid min-h-dvh w-full max-w-full grid-cols-1 overflow-x-clip bg-[#F4F7FA] text-[#0F172A] transition-colors duration-200 dark:bg-[#090F1E] dark:text-[#F8FAFC] lg:grid-cols-12">
      {/* Left Brand Showcase Panel (Desktop) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-slate-200 bg-white p-10 text-slate-800 shadow-sm transition-colors duration-200 dark:border-slate-800/90 dark:bg-[#0F172A] dark:text-slate-200 dark:shadow-none lg:col-span-5 lg:flex xl:p-12">
        {/* Subtle Teal & Blue Radial Glow (Dark Mode only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden bg-[radial-gradient(ellipse_80%_55%_at_18%_12%,rgba(13,148,136,0.28),transparent_62%),radial-gradient(ellipse_70%_50%_at_88%_88%,rgba(37,99,235,0.18),transparent_65%)] dark:block"
        />

        {/* Brand Logo & Tagline */}
        <div className="relative z-10 flex items-center gap-3.5">
          <DataCareLogo className="h-12 w-12" />
          <div>
            <p className="font-heading text-2xl font-bold tracking-tight text-slate-900 transition-colors duration-200 dark:text-white">
              Data
              <span className="text-[#0D9488] dark:text-[#14B8A6]">Care</span>
            </p>
            <p className="text-xs font-medium tracking-wide text-slate-600 transition-colors duration-200 dark:text-slate-400">
              {t.brandSubtitle}
            </p>
          </div>
        </div>

        {/* Hero Copy & Value Highlights */}
        <div className="relative z-10 my-auto space-y-6 py-10">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200/90 bg-teal-50/75 px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-[#0D9488] transition-colors duration-200 dark:border-[#10B981]/30 dark:bg-[#10B981]/10 dark:text-[#34D399]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#0D9488] dark:bg-[#10B981]"
                aria-hidden="true"
              />
              {t.statusBadge}
            </span>

            <h1 className="font-heading text-3xl leading-tight font-bold tracking-tight text-slate-900 transition-colors duration-200 dark:text-white xl:text-4xl">
              {copy.heroHeadline}
            </h1>

            <p className="max-w-md text-sm leading-relaxed text-pretty text-slate-600 transition-colors duration-200 dark:text-slate-300">
              {copy.heroDescription}
            </p>
          </div>

          <ul className="space-y-3 pt-2">
            {copy.heroHighlights.map((highlight) => (
              <li
                key={highlight}
                className="flex items-start gap-2.5 text-sm text-slate-800 transition-colors duration-200 dark:text-slate-200"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488] dark:text-[#10B981]"
                  aria-hidden="true"
                />
                <span className="leading-snug text-pretty">{highlight}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Local Privacy Strip */}
        <div className="relative z-10 border-t border-slate-200 pt-5 transition-colors duration-200 dark:border-slate-800/90">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Lock
              className="h-3.5 w-3.5 shrink-0 text-[#0D9488] dark:text-[#14B8A6]"
              aria-hidden="true"
            />
            <span>{copy.localPrivacyBadge}</span>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Panel */}
      <main className="bg-datacare-glow flex min-w-0 flex-col justify-between px-4 py-5 sm:px-10 sm:py-8 lg:col-span-7">
        {/* Top Bar: Mobile Brand + Language & Theme Controls */}
        <div className="mx-auto flex w-full max-w-md flex-wrap items-center justify-between gap-2.5 lg:max-w-none">
          <div className="flex items-center gap-2.5 lg:hidden">
            <DataCareLogo className="h-9 w-9" />
            <div>
              <p className="font-heading text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                Data<span className="text-[#0D9488] dark:text-[#14B8A6]">Care</span>
              </p>
              <p className="text-[11px] leading-tight text-slate-600 dark:text-slate-300">
                {t.brandSubtitle}
              </p>
            </div>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            {/* Language Switcher */}
            <div
              role="group"
              aria-label={t.languageSwitcherLabel}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200/95 bg-white p-1 shadow-xs transition-colors duration-150 dark:border-white/12 dark:bg-[#1E293B]"
            >
              <Globe
                className="mr-0.5 ml-1.5 h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={() => onSelectLang('id')}
                aria-pressed={lang === 'id'}
                className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                  lang === 'id'
                    ? 'bg-[#0D9488] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]'
                }`}
              >
                ID
              </button>
              <span
                aria-hidden="true"
                className="text-xs text-slate-300 dark:text-slate-600"
              >
                |
              </span>
              <button
                type="button"
                onClick={() => onSelectLang('en')}
                aria-pressed={lang === 'en'}
                className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                  lang === 'en'
                    ? 'bg-[#0D9488] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]'
                }`}
              >
                EN
              </button>
            </div>

            {/* Theme Switcher */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/95 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-[#0D9488]/50 hover:bg-slate-50 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-white/12 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:border-teal-400/50 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.themeToLight}</span>
                </>
              ) : (
                <>
                  <Moon
                    className="h-4 w-4 text-[#0D9488]"
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">{t.themeToDark}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Centered Auth Card */}
        <div className="mx-auto my-6 w-full max-w-md sm:my-8">
          <div className="rounded-2xl border border-slate-200/95 bg-white p-5 shadow-md shadow-slate-900/[0.05] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-xl dark:shadow-black/35 sm:p-7">
            {/* Login / Register Segmented Tabs */}
            <div
              role="tablist"
              aria-label={copy.loginTitle}
              className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-white/10 dark:bg-[#0F172A]/85"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isRegister}
                onClick={() => switchMode('login')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                  !isRegister
                    ? 'bg-[#0D9488] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-[#F8FAFC]'
                }`}
              >
                {copy.loginTab}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegister}
                onClick={() => switchMode('register')}
                className={`cursor-pointer rounded-lg py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                  isRegister
                    ? 'bg-[#0D9488] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-[#F8FAFC]'
                }`}
              >
                {copy.registerTab}
              </button>
            </div>

            {/* Card Heading */}
            <div className="mt-5">
              <h2 className="font-heading text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                {isRegister ? copy.registerTitle : copy.loginTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {isRegister ? copy.registerSubtitle : copy.loginSubtitle}
              </p>
            </div>

            {/* Error Alert */}
            {errorKey && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                  aria-hidden="true"
                />
                <span>{copy.errors[errorKey]}</span>
              </div>
            )}

            {/* Auth Form */}
            <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
              {isRegister && (
                <div>
                  <label
                    htmlFor={nameId}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {copy.nameLabel}
                  </label>
                  <div className="relative mt-1.5">
                    <User
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                      aria-hidden="true"
                    />
                    <input
                      id={nameId}
                      type="text"
                      autoComplete="name"
                      value={name}
                      placeholder={copy.namePlaceholder}
                      onChange={(event) => setName(event.target.value)}
                      className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#0F172A] shadow-xs transition-colors focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-[#F8FAFC] dark:focus:border-teal-400 dark:focus:ring-teal-400/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor={emailId}
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {copy.emailLabel}
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    id={emailId}
                    type="email"
                    autoComplete="email"
                    value={email}
                    placeholder={copy.emailPlaceholder}
                    onChange={(event) => setEmail(event.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#0F172A] shadow-xs transition-colors focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-[#F8FAFC] dark:focus:border-teal-400 dark:focus:ring-teal-400/20"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={passwordId}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {copy.passwordLabel}
                  </label>
                  {isRegister && (
                    <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                      {copy.passwordHint}
                    </span>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500"
                    aria-hidden="true"
                  />
                  <input
                    id={passwordId}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      isRegister ? 'new-password' : 'current-password'
                    }
                    value={password}
                    placeholder={copy.passwordPlaceholder}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pr-10 pl-10 text-sm text-[#0F172A] shadow-xs transition-colors focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-[#F8FAFC] dark:focus:border-teal-400 dark:focus:ring-teal-400/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? copy.hidePasswordAria
                        : copy.showPasswordAria
                    }
                    className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-300"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-[#0F766E] hover:to-[#1D4ED8] hover:shadow-md hover:shadow-[#0D9488]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <span>
                  {isRegister
                    ? copy.registerSubmitButton
                    : copy.loginSubmitButton}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-px flex-1 bg-[#E2E8F0] dark:bg-slate-700"
              />
              <span className="font-mono text-[11px] font-medium tracking-wide text-slate-400 uppercase dark:text-slate-500">
                {copy.orDivider}
              </span>
              <span
                aria-hidden="true"
                className="h-px flex-1 bg-[#E2E8F0] dark:bg-slate-700"
              />
            </div>

            {/* 1-Click Recruiter / Guest Demo Mode Button */}
            <button
              type="button"
              onClick={onStartDemo}
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#0D9488]/35 bg-teal-50/60 px-4 py-2.5 text-sm font-semibold text-[#0D9488] transition-all duration-150 hover:border-[#0D9488]/65 hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-teal-400/35 dark:bg-[#0D9488]/15 dark:text-teal-300 dark:hover:border-teal-400/60 dark:hover:bg-[#0D9488]/25"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{copy.demoButton}</span>
            </button>
            <p className="mt-2.5 text-center text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              {copy.demoHint}
            </p>

            {/* Bottom Mode Switch Link */}
            <p className="mt-5 border-t border-slate-200 pt-4 text-center text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
              {isRegister
                ? copy.switchToLoginPrompt
                : copy.switchToRegisterPrompt}{' '}
              <button
                type="button"
                onClick={() => switchMode(isRegister ? 'login' : 'register')}
                className="cursor-pointer font-semibold text-[#0D9488] hover:underline dark:text-teal-400"
              >
                {isRegister
                  ? copy.switchToLoginAction
                  : copy.switchToRegisterAction}
              </button>
            </p>
          </div>
        </div>

        {/* Mobile Privacy Note Footer */}
        <div className="mx-auto flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-300 lg:invisible">
          <Lock
            className="h-3 w-3 shrink-0 text-[#0D9488] dark:text-teal-400"
            aria-hidden="true"
          />
          <span>{copy.localPrivacyBadge}</span>
        </div>
      </main>
    </div>
  )
}

export default AuthPage
