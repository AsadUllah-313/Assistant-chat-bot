// 'use client';

// import { useState, useEffect, useRef } from 'react';

// export default function ChatWidget() {
//   const [isOpen, setIsOpen] = useState(false);
//   const [messages, setMessages] = useState([
//     { role: 'assistant', content: 'Hi! Main aapki kaise madad kar sakta hoon?', products: null, typed: true },
//   ]);
//   const [history, setHistory] = useState([]);
//   const historyRef = useRef([]);
//   const [input, setInput] = useState('');
//   const [loading, setLoading] = useState(false);
//   const [typingText, setTypingText] = useState('');
//   const [showNudge, setShowNudge] = useState(false);
//   const [selectedImage, setSelectedImage] = useState(null);
//   const scrollRef = useRef(null);

//   // Voice input ke liye state/refs
//   const [voiceSupported, setVoiceSupported] = useState(false);
//   const [isListening, setIsListening] = useState(false);
//   const recognitionRef = useRef(null);
//   const lastInputViaVoiceRef = useRef(false);

//   const storeDomain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;

//   // Naye messages aane par neeche scroll karo
//   useEffect(() => {
//     if (scrollRef.current) {
//       scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
//     }
//   }, [messages, typingText]);

//   // Proactive engagement: 30 second baad nudge dikhao (agar chat abhi tak band hai)
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       if (!isOpen) {
//         setShowNudge(true);
//       }
//     }, 30000);

//     return () => clearTimeout(timer);
//   }, [isOpen]);

//   // Speech Recognition setup (sirf ek dafa, component load hote waqt)
//   useEffect(() => {
//     const SpeechRecognitionClass =
//       typeof window !== 'undefined' &&
//       (window.SpeechRecognition || window.webkitSpeechRecognition);

//     if (!SpeechRecognitionClass) return;

//     setVoiceSupported(true);

//     const recognition = new SpeechRecognitionClass();
//     recognition.continuous = false;
//     recognition.interimResults = false;
//     recognition.lang = 'en-US';

//     recognition.onresult = (event) => {
//       const transcript = event.results[0][0].transcript;
//       setIsListening(false);
//       sendMessage(transcript, true);
//     };

//     recognition.onerror = () => setIsListening(false);
//     recognition.onend = () => setIsListening(false);

//     recognitionRef.current = recognition;
//   }, []);

//   function startListening() {
//     if (recognitionRef.current && !isListening) {
//       setIsListening(true);
//       recognitionRef.current.start();
//     }
//   }

//   function speakText(text) {
//     if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
//     window.speechSynthesis.cancel();
//     const utterance = new SpeechSynthesisUtterance(text);
//     window.speechSynthesis.speak(utterance);
//   }

//   // Typewriter effect: last assistant message ko letter-by-letter reveal karo
//   function typeOutMessage(fullText, onDone) {
//     let i = 0;
//     setTypingText('');
//     const interval = setInterval(() => {
//       i++;
//       setTypingText(fullText.slice(0, i));
//       if (i >= fullText.length) {
//         clearInterval(interval);
//         onDone();
//       }
//     }, 18);
//   }

//   // overrideText/viaVoice = voice input ke liye; selectedImage state = image ke liye
//   async function sendMessage(overrideText, viaVoice = false) {
//     const userMessage = typeof overrideText === 'string' ? overrideText : input;
//     const imageToSend = selectedImage;

//     if (!userMessage?.trim() && !imageToSend) return;

//     lastInputViaVoiceRef.current = viaVoice;

//     if (typeof overrideText !== 'string') {
//       setInput('');
//     }
//     setSelectedImage(null);

//     setMessages((prev) => [
//       ...prev,
//       {
//         role: 'user',
//         content: userMessage || '📷 Image bheji',
//         products: null,
//         typed: true,
//         previewImage: imageToSend,
//       },
//     ]);
//     setLoading(true);

//     try {
//       const response = await fetch('/api/chat', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ message: userMessage, history: historyRef.current, image: imageToSend }),
//       });

//       const data = await response.json();
//       setLoading(false);

//       const replyText = data.reply || 'Maazrat, jawab nahi mil saka. Dobara try karein.';

//       typeOutMessage(replyText, () => {
//         setMessages((prev) => [
//           ...prev,
//           { role: 'assistant', content: replyText, products: data.products, typed: true },
//         ]);
//         setTypingText('');

//         if (lastInputViaVoiceRef.current) {
//           speakText(replyText);
//         }
//       });

//       setHistory(data.updatedHistory);
//       historyRef.current = data.updatedHistory;
//     } catch (err) {
//       setLoading(false);
//       setMessages((prev) => [
//         ...prev,
//         { role: 'assistant', content: 'Maazrat, kuch masla ho gaya. Dobara try karein.', products: null, typed: true },
//       ]);
//     }
//   }

//   function handleKeyDown(e) {
//     if (e.key === 'Enter') sendMessage();
//   }

//   function handleImageSelect(e) {
//     const file = e.target.files[0];
//     if (!file) return;
//     const reader = new FileReader();
//     reader.onloadend = () => setSelectedImage(reader.result);
//     reader.readAsDataURL(file);
//   }

//   return (
//     <div className="fixed bottom-5 right-5 z-50 font-sans">
//       {/* Bubble button + nudge */}
//       {!isOpen && (
//         <div className="relative">
//           {showNudge && (
//             <div
//               onClick={() => {
//                 setIsOpen(true);
//                 setShowNudge(false);
//               }}
//               className="absolute bottom-20 right-0 bg-white border border-gray-200 shadow-lg rounded-2xl rounded-br-sm px-4 py-2 text-sm text-gray-700 w-48 cursor-pointer animate-bounce"
//             >
//               Hello! May I help you? 👋
//               <button
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   setShowNudge(false);
//                 }}
//                 className="absolute -top-2 -right-2 bg-gray-300 hover:bg-gray-400 rounded-full w-5 h-5 flex items-center justify-center text-xs"
//               >
//                 ✕
//               </button>
//             </div>
//           )}
//           <button
//             onClick={() => {
//               setIsOpen(true);
//               setShowNudge(false);
//             }}
//             className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full w-16 h-16 flex items-center justify-center shadow-xl text-2xl hover:scale-105 transition-transform"
//           >
//             💬
//           </button>
//         </div>
//       )}

//       {/* Chat window */}
//       {isOpen && (
//         <div className="w-96 h-[32rem] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200">
//           {/* Header */}
//           <div className="bg-gradient-to-r from-emerald-500 to-teal-600 text-white p-4 flex justify-between items-center">
//             <div className="flex items-center gap-2">
//               <span className="w-2.5 h-2.5 bg-green-300 rounded-full inline-block"></span>
//               <span className="font-semibold text-sm">Store Assistant</span>
//             </div>
//             <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white text-lg">
//               ✕
//             </button>
//           </div>

//           {/* Messages */}
//           <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50">
//             {messages.map((msg, i) => (
//               <div key={i} className={msg.role === 'user' ? 'text-right' : 'text-left'}>
//                 {msg.previewImage && (
//                   <img
//                     src={msg.previewImage}
//                     alt="sent"
//                     className="inline-block w-24 h-24 object-cover rounded-lg mb-1 border"
//                   />
//                 )}
//                 <div
//                   className={`inline-block px-3 py-2 rounded-2xl text-sm max-w-[85%] whitespace-pre-wrap ${
//                     msg.role === 'user'
//                       ? 'bg-emerald-600 text-white rounded-br-sm'
//                       : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
//                   }`}
//                 >
//                   {msg.content}
//                 </div>

//                 {/* Product cards */}
//                 {msg.products && msg.products.length > 0 && (
//                   <div className="mt-2 grid grid-cols-1 gap-2">
//                     {msg.products.map((p) => (
//                       <a
//                         key={p.id}
//                         href={`https://${storeDomain}/products/${p.handle}`}
//                         target="_blank"
//                         rel="noopener noreferrer"
//                         className="flex items-center gap-2 border border-gray-200 rounded-xl p-2 hover:shadow-md hover:border-emerald-300 transition-all bg-white"
//                       >
//                         {p.image && (
//                           <img src={p.image} alt={p.title} className="w-12 h-12 object-cover rounded-lg" />
//                         )}
//                         <div className="text-left">
//                           <div className="text-xs font-medium text-gray-800">{p.title}</div>
//                           <div className="text-xs text-gray-500">
//                             {p.inStock ? `${p.currency} ${p.price}` : 'Out of stock'}
//                           </div>
//                         </div>
//                       </a>
//                     ))}
//                   </div>
//                 )}
//               </div>
//             ))}

//             {typingText && (
//               <div className="text-left">
//                 <div className="inline-block px-3 py-2 rounded-2xl rounded-bl-sm text-sm max-w-[85%] whitespace-pre-wrap bg-white text-gray-800 border border-gray-200">
//                   {typingText}
//                   <span className="animate-pulse">▍</span>
//                 </div>
//               </div>
//             )}

//             {loading && (
//               <div className="text-left">
//                 <div className="inline-flex gap-1 px-3 py-2 rounded-2xl bg-white border border-gray-200">
//                   <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
//                   <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
//                   <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
//                 </div>
//               </div>
//             )}
//           </div>

//           {/* Image preview (agar select ki ho, bhejne se pehle) */}
//           {selectedImage && (
//             <div className="px-3 pt-2 bg-white flex items-center gap-2 border-t border-gray-100">
//               <img src={selectedImage} alt="preview" className="w-10 h-10 object-cover rounded-lg border" />
//               <span className="text-xs text-gray-500 flex-1">Image attached</span>
//               <button onClick={() => setSelectedImage(null)} className="text-xs text-red-500">
//                 Remove
//               </button>
//             </div>
//           )}

//           {/* Input */}
//           <div className="p-3 border-t border-gray-200 flex gap-2 bg-white items-center">
//             <input
//               type="file"
//               accept="image/*"
//               id="imageUpload"
//               className="hidden"
//               onChange={handleImageSelect}
//             />
//             <label
//               htmlFor="imageUpload"
//               className="w-9 h-9 flex items-center justify-center rounded-full border border-gray-300 cursor-pointer text-lg flex-shrink-0"
//             >
//               📷
//             </label>

//             <input
//               value={input}
//               onChange={(e) => setInput(e.target.value)}
//               onKeyDown={handleKeyDown}
//               placeholder="Message..."
//               className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm text-gray-900 placeholder-gray-400 bg-white outline-none focus:ring-2 focus:ring-emerald-400"
//             />

//             {/* Mic button — sirf tab dikhega jab browser support kare */}
//             {voiceSupported && (
//               <button
//                 onClick={startListening}
//                 title="Voice se bolo"
//                 className={`rounded-full w-9 h-9 flex items-center justify-center flex-shrink-0 transition-colors ${
//                   isListening
//                     ? 'bg-red-500 text-white animate-pulse'
//                     : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
//                 }`}
//               >
//                 🎤
//               </button>
//             )}

//             <button
//               onClick={() => sendMessage()}
//               className="bg-emerald-600 text-white rounded-full w-9 h-9 flex items-center justify-center hover:bg-emerald-700 transition-colors flex-shrink-0"
//             >
//               ➤
//             </button>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }






'use client';

import { useState, useEffect, useRef } from 'react';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi! Main aapki kaise madad kar sakta hoon?', products: null, typed: true },
  ]);
  const [history, setHistory] = useState([]);
  const historyRef = useRef([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [typingText, setTypingText] = useState('');
  const [showNudge, setShowNudge] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const scrollRef = useRef(null);

  // Voice input ke liye state/refs
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);
  const lastInputViaVoiceRef = useRef(false);

  // NAYA: Store customization settings (Admin page se save hoti hain)
  const [settings, setSettings] = useState({
    primary_color: '#059669', // purana default emerald color — fetch fail ho to widget waisa hi dikhega jaisa pehle tha
    font: 'inherit',
  });

  const storeDomain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;

  // NAYA: Component load hote hi settings fetch karo
  useEffect(() => {
    fetch(`/api/settings?store=${storeDomain}`)
      .then((res) => res.json())
      .then((data) => {
        setSettings({
          primary_color: data.primary_color || '#059669',
          font: data.font || 'inherit',
        });
      })
      .catch(() => {
        // Fetch fail ho to defaults hi rehne do — widget kabhi broken nahi dikhna chahiye
      });
  }, [storeDomain]);

  // Naye messages aane par neeche scroll karo
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typingText]);

  // Proactive engagement: 30 second baad nudge dikhao (agar chat abhi tak band hai)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isOpen) {
        setShowNudge(true);
      }
    }, 30000);

    return () => clearTimeout(timer);
  }, [isOpen]);

  // Speech Recognition setup (sirf ek dafa, component load hote waqt)
  useEffect(() => {
    const SpeechRecognitionClass =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognitionClass) return;

    setVoiceSupported(true);

    const recognition = new SpeechRecognitionClass();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setIsListening(false);
      sendMessage(transcript, true);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
  }, []);

  function startListening() {
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      recognitionRef.current.start();
    }
  }

  function speakText(text) {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
  }

  // Typewriter effect: last assistant message ko letter-by-letter reveal karo
  function typeOutMessage(fullText, onDone) {
    let i = 0;
    setTypingText('');
    const interval = setInterval(() => {
      i++;
      setTypingText(fullText.slice(0, i));
      if (i >= fullText.length) {
        clearInterval(interval);
        onDone();
      }
    }, 18);
  }

  // overrideText/viaVoice = voice input ke liye; selectedImage state = image ke liye
  async function sendMessage(overrideText, viaVoice = false) {
    const userMessage = typeof overrideText === 'string' ? overrideText : input;
    const imageToSend = selectedImage;

    if (!userMessage?.trim() && !imageToSend) return;

    lastInputViaVoiceRef.current = viaVoice;

    if (typeof overrideText !== 'string') {
      setInput('');
    }
    setSelectedImage(null);

    setMessages((prev) => [
      ...prev,
      {
        role: 'user',
        content: userMessage || '📷 Image bheji',
        products: null,
        typed: true,
        previewImage: imageToSend,
      },
    ]);
    setLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, history: historyRef.current, image: imageToSend }),
      });

      const data = await response.json();
      setLoading(false);

      const replyText = data.reply || 'Maazrat, jawab nahi mil saka. Dobara try karein.';

      typeOutMessage(replyText, () => {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: replyText, products: data.products, typed: true },
        ]);
        setTypingText('');

        if (lastInputViaVoiceRef.current) {
          speakText(replyText);
        }
      });

      setHistory(data.updatedHistory);
      historyRef.current = data.updatedHistory;
    } catch (err) {
      setLoading(false);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: 'Maazrat, kuch masla ho gaya. Dobara try karein.', products: null, typed: true },
      ]);
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') sendMessage();
  }

  function handleImageSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setSelectedImage(reader.result);
    reader.readAsDataURL(file);
  }

  return (
    // NAYA: Root div pe CSS variable set ki — isse poora widget (bubble, header, messages,
    // hover states, focus ring — sab) isi ek variable ko follow karega
    <div
      className="fixed bottom-5 right-5 z-50 font-sans"
      style={{ '--primary-color': settings.primary_color, fontFamily: settings.font }}
    >
      {/* Bubble button + nudge */}
      {!isOpen && (
        <div className="relative">
          {showNudge && (
            <div
              onClick={() => {
                setIsOpen(true);
                setShowNudge(false);
              }}
              className="absolute bottom-20 right-0 bg-white border border-gray-200 shadow-lg rounded-2xl rounded-br-sm px-4 py-2 text-sm text-gray-700 w-48 cursor-pointer animate-bounce"
            >
              Hello! May I help you? 👋
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowNudge(false);
                }}
                className="absolute -top-2 -right-2 bg-gray-300 hover:bg-gray-400 rounded-full w-5 h-5 flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>
          )}
          <button
            onClick={() => {
              setIsOpen(true);
              setShowNudge(false);
            }}
            className="bg-[var(--primary-color)] text-white rounded-full w-16 h-16 flex items-center justify-center shadow-xl text-2xl hover:scale-105 transition-transform"
          >
            💬
          </button>
        </div>
      )}

      {/* Chat window */}
      {isOpen && (
        <div className="w-96 h-[32rem] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-200">
          {/* Header */}
          <div className="bg-[var(--primary-color)] text-white p-4 flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 bg-green-300 rounded-full inline-block"></span>
              <span className="font-semibold text-sm">Store Assistant</span>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white text-lg">
              ✕
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-3 bg-gray-50">
            {messages.map((msg, i) => (
              <div key={i} className={msg.role === 'user' ? 'text-right' : 'text-left'}>
                {msg.previewImage && (
                  <img
                    src={msg.previewImage}
                    alt="sent"
                    className="inline-block w-24 h-24 object-cover rounded-lg mb-1 border"
                  />
                )}
                <div
                  className={`inline-block px-3 py-2 rounded-2xl text-sm max-w-[85%] whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[var(--primary-color)] text-white rounded-br-sm'
                      : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Product cards */}
                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2 grid grid-cols-1 gap-2">
                    {msg.products.map((p) => (
                      <a
                        key={p.id}
                        href={`https://${storeDomain}/products/${p.handle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 border border-gray-200 rounded-xl p-2 hover:shadow-md hover:border-[var(--primary-color)] transition-all bg-white"
                      >
                        {p.image && (
                          <img src={p.image} alt={p.title} className="w-12 h-12 object-cover rounded-lg" />
                        )}
                        <div className="text-left">
                          <div className="text-xs font-medium text-gray-800">{p.title}</div>
                          <div className="text-xs text-gray-500">
                            {p.inStock ? `${p.currency} ${p.price}` : 'Out of stock'}
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {typingText && (
              <div className="text-left">
                <div className="inline-block px-3 py-2 rounded-2xl rounded-bl-sm text-sm max-w-[85%] whitespace-pre-wrap bg-white text-gray-800 border border-gray-200">
                  {typingText}
                  <span className="animate-pulse">▍</span>
                </div>
              </div>
            )}

            {loading && (
              <div className="text-left">
                <div className="inline-flex gap-1 px-3 py-2 rounded-2xl bg-white border border-gray-200">
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></span>
                </div>
              </div>
            )}
          </div>

          {/* Image preview (agar select ki ho, bhejne se pehle) */}
          {selectedImage && (
            <div className="px-3 pt-2 bg-white flex items-center gap-2 border-t border-gray-100">
              <img src={selectedImage} alt="preview" className="w-10 h-10 object-cover rounded-lg border" />
              <span className="text-xs text-gray-500 flex-1">Image attached</span>
              <button onClick={() => setSelectedImage(null)} className="text-xs text-red-500">
                Remove
              </button>
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-gray-200 flex gap-2 bg-white items-center">
            <input
              type="file"
              accept="image/*"
              id="imageUpload"
              className="hidden"
              onChange={handleImageSelect}
            />
            <label
              htmlFor="imageUpload"
              className="w-9 h-9 flex items-center justify-center rounded-full border border-gray-300 cursor-pointer text-lg flex-shrink-0"
            >
              📷
            </label>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Message..."
              className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm text-gray-900 placeholder-gray-400 bg-white outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
            />

            {/* Mic button — sirf tab dikhega jab browser support kare (functional color hai, isliye theme se independent rakha) */}
            {voiceSupported && (
              <button
                onClick={startListening}
                title="Voice se bolo"
                className={`rounded-full w-9 h-9 flex items-center justify-center flex-shrink-0 transition-colors ${
                  isListening
                    ? 'bg-red-500 text-white animate-pulse'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                🎤
              </button>
            )}

            <button
              onClick={() => sendMessage()}
              className="bg-[var(--primary-color)] text-white rounded-full w-9 h-9 flex items-center justify-center hover:opacity-90 transition-opacity flex-shrink-0"
            >
              ➤
            </button>
          </div>
        </div>
      )}
    </div>
  );
}