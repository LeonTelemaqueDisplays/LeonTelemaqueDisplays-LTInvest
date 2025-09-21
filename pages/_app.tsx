import type { AppProps } from 'next/app';
import '../styles/globals.css';
import dynamic from 'next/dynamic';
import Head from 'next/head';

const FloatingAssistant = dynamic(() => import('../components/FloatingAssistant'), { ssr: false });

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Head>
        <title>LTInvest</title>
      </Head>
      <Component {...pageProps} />
      <FloatingAssistant />
    </>
  );
}
