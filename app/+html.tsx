import type { ReactNode } from 'react';
import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';

export default function Root({ children }: { children: ReactNode }) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();

  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <title>Kerala Results</title>
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover" />
        <ScrollViewStyleReset />
        {/* 全站隐藏滚动条（仅 Web；原生端本就不渲染滚动条）：Firefox 走 scrollbar-width，WebKit 系走 ::-webkit-scrollbar */}
        <style>
          {`
            * { scrollbar-width: none; -ms-overflow-style: none; }
            *::-webkit-scrollbar { display: none; }
          `}
        </style>
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
