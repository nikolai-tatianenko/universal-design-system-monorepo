import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ShowcaseScreen } from '@universal-ds/app';
import './global.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing #root element');

createRoot(container).render(
  <StrictMode>
    <ShowcaseScreen
      host="Vite"
      catalogLink={
        <a className="showcase-demo-link showcase-catalog-link" href="./storybook/">
          Browse components
        </a>
      }
      demoLink={
        <a className="showcase-demo-link" href="#workspace-demo">
          Try the live demo
        </a>
      }
    />
  </StrictMode>,
);
