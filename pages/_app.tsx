import type { AppProps } from 'next/app';
import { JetBrains_Mono } from 'next/font/google';
import { FxProvider, type FxInitialData } from '@/context/FxContext';
import '@/styles/globals.css';

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

export default function App({ Component, pageProps }: AppProps<{ initial?: FxInitialData }>) {
  const page = <Component {...pageProps} />;
  return (
    <>
      {/* Defined on :root so body and the modal portal root (outside #__next) get the font too. */}
      <style jsx global>{`
        :root {
          --font-mono: ${mono.style.fontFamily};
        }
      `}</style>
      {pageProps.initial ? <FxProvider initial={pageProps.initial}>{page}</FxProvider> : page}
    </>
  );
}
