import { Logo } from '@/components/ui'
import { PostboxArt } from '@/components/art/post'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-blush p-10 md:flex"><Logo /><div className="mx-auto w-full max-w-[330px]"><PostboxArt name="You?" count={3} /></div><p className="font-display text-xl text-burgundy">A little love, delivered.</p></aside>
      <main className="flex flex-col px-5 py-6 sm:px-12"><div className="md:hidden"><Logo /></div><div className="m-auto w-full max-w-md py-10">{children}</div></main>
    </div>)
}
