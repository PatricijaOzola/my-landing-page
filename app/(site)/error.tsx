'use client'
export default function Problem({ reset }: { reset: () => void }) { return <div className="mx-auto max-w-md py-16 text-center"><h1 className="text-burgundy">The post is delayed</h1><p className="mt-4 text-cocoa">Something went wrong on our side. Your letters are safe.</p><button className="btn mt-6" onClick={reset}>Try again</button></div> }
