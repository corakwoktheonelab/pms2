import { AppProps } from 'next/app';
import '@/styles/theone-tokens.css';
import '@/styles/theone-components.css';
import '@/styles/central-admin.css';

function MyApp({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}

export default MyApp;
