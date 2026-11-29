import { Poppins } from 'next/font/google';
import './globals.css';
import ToasterClient from './components/ToasterClient';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-poppins',
});

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#15803d',
};

export const metadata = {
  metadataBase: new URL('https://svr.kluniversity.in'),
  title: {
    default: 'Smart Village Revolution | KL University',
    template: '%s | Smart Village Revolution',
  },
  openGraph: {
    type: 'website',
    siteName: 'Smart Village Revolution',
    title: 'Smart Village Revolution | KL University',
    description:
      'Rural development programme of K L Deemed to be University, working with adopted villages on health, education, agriculture, infrastructure and more.',
  },
  description:
    "Smart Village Revolution at K L Deemed to be University is a rural development programme broadly focusing upon the development in the villages which includes social development, cultural development and spread motivation among the people on social mobilization of the village community. The programme was launched by the President of KLEF, Hon'ble Shri Koneru Lakshmaiah on the birth anniversary of Jayaprakash Narayan, on 11 October 2014.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className={poppins.className}>
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <div id="main-content">{children}</div>
        <ToasterClient />
      </body>
    </html>
  );
}
