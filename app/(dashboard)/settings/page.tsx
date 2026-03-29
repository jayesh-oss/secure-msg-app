import Settings from '@/components/settings/Settings'

export const metadata = {
  title: 'Settings | SecureMsg',
}

export default function SettingsPage() {
  return (
    <>
      <div className="h-16 border-b border-white/5 backdrop-blur-md flex items-center px-6 shrink-0 relative z-20 sticky top-0 bg-background/50">
        <h2 className="font-semibold text-white tracking-wide">Dashboard Settings</h2>
      </div>
      <Settings />
    </>
  )
}
