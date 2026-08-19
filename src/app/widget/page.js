import ChatWidget from '../components/ChatWidget';

export default function WidgetPage() {
  return (
    <>
      <style>{`
        html, body {
          background: transparent !important;
          margin: 0;
          padding: 0;
        }
      `}</style>
      <ChatWidget />
    </>
  );
}