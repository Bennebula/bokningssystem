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

      {/* Widget Container */}
      <div
        id="booking-widget-container"
        className="w-full max-w-2xl min-h-[600px] border rounded-xl bg-white dark:bg-zinc-800 shadow-lg overflow-hidden"
      >
        {/* Widget will be injected here by the script */}
      </div>

      {/* Load the widget script */}
      <Script
        src="/widget.js"
        strategy="afterInteractive"
        onLoad={() => {
          console.log('Widget script loaded successfully');
          // If the widget requires a manual init call, it would go here.
          // Assuming it self-initializes or attaches to the DOM.
        }}
      />
    </div>
  );
}
