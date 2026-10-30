'use client';

import Script from 'next/script';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-zinc-50 dark:bg-zinc-900 p-4">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-zinc-900 dark:text-white mb-2">
          Bokningssystem Demo
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Välkommen till vår bokningssida. Widgeten laddas nedan.
        </p>
      </div>

      {/*
          The widget looks for [data-booking-inline] to render inline.
          If this is removed, it will default to a floating widget.
      */}
      <div
        data-booking-inline
        data-site-key="hms_site_key_123"
        className="w-full max-w-2xl min-h-[600px] border rounded-xl bg-white dark:bg-zinc-800 shadow-lg overflow-hidden"
      >
        <div className="p-8 text-center text-zinc-400">
          Loading widget...
        </div>
      </div>

      {/*
          The widget REQUIRES a data-site-key attribute on the script tag.
          REPLACE 'placeholder-site-key' with your actual site key!
      */}
      <Script
        src="/widget.js"
        strategy="afterInteractive"
        data-site-key="hms_site_key_123"
        onLoad={() => {
          console.log('Widget script loaded successfully');
        }}
      />
    </div>
  );
}
