import { NextIntlClientProvider } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';

import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { NotFoundContent } from '@/components/layout/not-found-content';
import { Box, type SystemStyleObject } from '@/components/ui/chakra';
import { Provider } from '@/components/ui/provider';
import messages from '@/messages/sr.json';
import { petrusSerif } from '@/theme/fonts';

// Requests excluded from locale routing (e.g. missing images or old .php URLs).
export default function GlobalNotFound() {
  setRequestLocale('sr');

  return (
    <html lang="sr" className={petrusSerif.variable} data-scroll-behavior="smooth">
      <head>
        <meta name="robots" content="noindex" />
        <title>404 | Petrus Caffe</title>
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="icon" href="/favicon-96x96.png" sizes="96x96" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
        <link rel="manifest" href="/manifest.webmanifest" />
      </head>
      <body>
        <NextIntlClientProvider locale="sr" messages={messages}>
          <Provider>
            <Header />
            <Box as="main" id="main-content" tabIndex={-1} sx={style.layout.main}>
              <NotFoundContent />
            </Box>
            <Footer />
          </Provider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

const style = {
  layout: {
    main: {
      width: '100%',
      minHeight: '230px',
    },
  },
} satisfies Record<string, Record<string, SystemStyleObject>>;
