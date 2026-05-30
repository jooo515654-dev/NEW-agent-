// 🔑 مفتاح Groq API
const GROQ_API_KEY = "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";
const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

let conversations = [];
let currentConversationId = null;
let currentMessages = [];
let currentUserLanguage = 'arabic';
let currentTypingElement = null;
let currentTypingText = "";
let currentTypingIndex = 0;
let typingInterval = null;
let isBotTyping = false;

// كشف اللغة
const languageCodes = {
    arabic: { keywords: ['مرحبا', 'سلام', 'كيف', 'ماذا', 'لماذا', 'هل'] },
    english: { keywords: ['hello', 'hi', 'how', 'what', 'why', 'is'] },
    french: { keywords: ['bonjour', 'salut', 'comment', 'quoi', 'pourquoi'] },
    spanish: { keywords: ['hola', 'cómo', 'qué', 'por qué'] }
};

function detectLanguage(text) {
    const lowerText = text.toLowerCase();
    let bestMatch = 'arabic', maxScore = 0;
    for (const [lang, data] of Object.entries(languageCodes)) {
        let score = data.keywords.filter(k => lowerText.includes(k)).length;
        if (score > maxScore) { maxScore = score; bestMatch = lang; }
    }
    return bestMatch;
}

function removeMarkdownBold(text) { return text.replace(/\*\*(.*?)\*\*/g, '$1'); }
function cleanText(text) { return removeMarkdownBold(text).replace(/^[📱💬🌍⏸️🔗فيسبوك:تويتر:انستغرام:لينكدإن:]/gi, '').trim(); }
function convertUrlsToLinks(text) {
    return text.replace(/(https?:\/\/[^\s]+|www\.[^\s]+)/g, url => `<a href="${url.startsWith('http')?url:'https://'+url}" target="_blank">${url}</a>`);
}
function processBotReply(text) { return cleanText(text); }
function getSystemPrompt() { return `أنت مساعد ذكي مصري. أنت BBM 1.4.2، تم تطويرك بواسطة يوسف محمد إسماعيل.`; }

// ========== إضافة رسالة مباشرة ==========
function addMessageDirect(text, isUser) {
    const container = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
    
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    
    let processedText = text;
    if (!isUser) {
        processedText = processBotReply(processedText);
    }
    processedText = convertUrlsToLinks(processedText);
    
    // ✅ طريقة جديدة: إضافة النص كـ textContent ثم innerHTML
    if (!isUser) {
        // نضيف مسافة باستخدام document.createTextNode
        const spaceNode = document.createTextNode(' ');
        bubble.appendChild(spaceNode);
        // ثم نضيف باقي النص
        const span = document.createElement('span');
        span.innerHTML = processedText.replace(/\n/g, '<br>');
        bubble.appendChild(span);
    } else {
        bubble.innerHTML = processedText.replace(/\n/g, '<br>');
    }
    
    messageDiv.appendChild(bubble);
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
}

// ========== إضافة رسالة مع تأثير الكتابة ==========
function addMessageWithTyping(text, isUser) {
    if (isUser) {
        addMessageDirect(text, true);
        return;
    }
    
    let cleanReply = processBotReply(text);
    cleanReply = convertUrlsToLinks(cleanReply);
    
    const container = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message bot-message';
    
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    
    // ✅ إضافة مسافة أولاً
    const spaceNode = document.createTextNode(' ');
    bubble.appendChild(spaceNode);
    
    // إضافة span فارغ للكتابة فيه
    const textSpan = document.createElement('span');
    bubble.appendChild(textSpan);
    
    messageDiv.appendChild(bubble);
    container.appendChild(messageDiv);
    
    currentTypingElement = textSpan;
    currentTypingText = cleanReply;
    currentTypingIndex = 0;
    isBotTyping = true;
    
    changeToPauseButton();
    startTypingAnimation();
    
    container.scrollTop = container.scrollHeight;
}

// ========== أنيميشن الكتابة ==========
function startTypingAnimation() {
    if (typingInterval) clearInterval(typingInterval);
    
    typingInterval = setInterval(() => {
        if (isBotTyping && currentTypingElement && currentTypingIndex < currentTypingText.length) {
            let nextChar = currentTypingText[currentTypingIndex];
            currentTypingElement.innerHTML += nextChar;
            currentTypingIndex++;
            
            const container = document.getElementById('chatMessages');
            container.scrollTop = container.scrollHeight;
        } else if (currentTypingIndex >= currentTypingText.length) {
            clearInterval(typingInterval);
            typingInterval = null;
            isBotTyping = false;
            currentTypingElement = null;
            changeToSendButton();
        }
    }, 25);
}

function pauseTyping() {
    if (typingInterval) {
        clearInterval(typingInterval);
        typingInterval = null;
        isBotTyping = false;
        changeToResumeButton();
    }
}

function resumeTyping() {
    if (!isBotTyping && currentTypingElement && currentTypingText && currentTypingIndex < currentTypingText.length) {
        isBotTyping = true;
        changeToPauseButton();
        startTypingAnimation();
    }
}

const sendBtn = document.getElementById('sendBtn');
function changeToPauseButton() { sendBtn.innerHTML = '<i class="fas fa-pause"></i>'; sendBtn.onclick = () => { if(isBotTyping) pauseTyping(); }; }
function changeToResumeButton() { sendBtn.innerHTML = '<i class="fas fa-play"></i>'; sendBtn.onclick = () => { if(!isBotTyping && typingInterval===null && currentTypingIndex<currentTypingText.length) resumeTyping(); }; }
function changeToSendButton() { sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i>'; sendBtn.onclick = () => sendMessage(); }

let typingIndicator = null;
function showTypingIndicator() {
    const container = document.getElementById('chatMessages');
    if (typingIndicator) typingIndicator.remove();
    typingIndicator = document.createElement('div');
    typingIndicator.className = 'message bot-message';
    typingIndicator.id = 'typingIndicator';
    typingIndicator.innerHTML = `<div class="bubble"><div class="typing-indicator"><span></span><span></span><span></span></div></div>`;
    container.appendChild(typingIndicator);
    container.scrollTop = container.scrollHeight;
}
function hideTypingIndicator() { if (typingIndicator) { typingIndicator.remove(); typingIndicator = null; } }

// ========== إرسال الرسالة ==========
async function sendMessage() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    if (!message) return;
    
    if (typingInterval) {
        clearInterval(typingInterval);
        typingInterval = null;
        isBotTyping = false;
        currentTypingElement = null;
        changeToSendButton();
    }
    
    currentUserLanguage = detectLanguage(message);
    
    addMessageDirect(message, true);
    currentMessages.push({ role: 'user', content: message });
    input.value = '';
    
    const conv = conversations.find(c => c.id === currentConversationId);
    if (conv && conv.title === 'محادثة جديدة' && currentMessages.length === 1) {
        conv.title = message.substring(0, 30) + (message.length > 30 ? '...' : '');
        document.getElementById('chatTitle').innerHTML = `BBM <span class="model-version">1.4.2</span>`;
        renderConversationsList();
    }
    
    showTypingIndicator();
    
    try {
        const messagesToSend = [{ role: 'system', content: getSystemPrompt() }, ...currentMessages];
        
        const response = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${GROQ_API_KEY}` },
            body: JSON.stringify({ model: MODEL, messages: messagesToSend, temperature: 0.7, max_tokens: 1024 })
        });
        
        if (!response.ok) throw new Error();
        
        const data = await response.json();
        let botReply = data.choices[0].message.content;
        
        hideTypingIndicator();
        addMessageWithTyping(botReply, false);
        currentMessages.push({ role: 'assistant', content: botReply });
        if (conv) { conv.messages = currentMessages; saveData(); }
        
    } catch (error) {
        hideTypingIndicator();
        addMessageDirect('⚠️ عذراً، حدث خطأ. يرجى المحاولة مرة أخرى.', false);
        changeToSendButton();
    }
}

// باقي دوال إدارة المحادثات (نفس السابق)
function saveData() { localStorage.setItem('globalChatPro', JSON.stringify({ conversations, currentConversationId })); }

function renderConversationsList() {
    const container = document.getElementById('conversationsList');
    container.innerHTML = '';
    conversations.forEach(conv => {
        const item = document.createElement('div');
        item.className = `conversation-item ${currentConversationId === conv.id ? 'active' : ''}`;
        item.setAttribute('data-id', conv.id);
        item.innerHTML = `<i class="fas fa-comment"></i><span>${conv.title}</span><button class="delete-btn" data-id="${conv.id}"><i class="fas fa-trash"></i></button>`;
        item.onclick = (e) => { if (!e.target.closest('.delete-btn')) loadConversation(conv.id); };
        const deleteBtn = item.querySelector('.delete-btn');
        deleteBtn.onclick = (e) => { e.stopPropagation(); deleteConversation(conv.id); };
        container.appendChild(item);
    });
}

function newConversation() { 
    const newId = Date.now().toString(); 
    conversations.unshift({ id: newId, title: 'محادثة جديدة', messages: [] }); 
    currentConversationId = newId; 
    saveData(); 
    loadConversation(newId); 
    renderConversationsList(); 
}

function loadConversation(convId) {
    if (typingInterval) { clearInterval(typingInterval); typingInterval = null; isBotTyping = false; changeToSendButton(); }
    const conv = conversations.find(c => c.id === convId);
    if (!conv) return;
    currentConversationId = convId;
    currentMessages = [...(conv.messages || [])];
    document.getElementById('chatTitle').innerHTML = `BBM <span class="model-version">1.4.2</span>`;
    const container = document.getElementById('chatMessages');
    container.innerHTML = '';
    currentMessages.forEach(msg => addMessageDirect(msg.content, msg.role === 'user'));
    renderConversationsList();
    saveData();
}

function deleteConversation(convId) {
    conversations = conversations.filter(c => c.id !== convId);
    if (currentConversationId === convId) {
        if (conversations.length) loadConversation(conversations[0].id);
        else newConversation();
    }
    renderConversationsList();
    saveData();
}

// خلفية المحادثة
function initBackgroundSettings() {
    const bgBtn = document.getElementById('backgroundSettingsBtn');
    const modal = document.getElementById('backgroundModal');
    const closeBtn = document.getElementById('closeBgModal');
    const bgOptions = document.querySelectorAll('.bg-option');
    const bgUrlDiv = document.getElementById('bgUrlInput');
    const applyUrlBtn = document.getElementById('applyBgUrl');
    const chatMessages = document.getElementById('chatMessages');
    
    const savedBg = localStorage.getItem('chatBackground');
    if (savedBg) {
        if (savedBg === 'gradient') {
            chatMessages.classList.add('bg-gradient');
        } else if (savedBg.startsWith('url(')) {
            chatMessages.style.backgroundImage = savedBg;
        }
    }
    
    bgBtn.addEventListener('click', () => { modal.style.display = 'flex'; });
    closeBtn.addEventListener('click', () => { modal.style.display = 'none'; });
    
    bgOptions.forEach(opt => {
        opt.addEventListener('click', () => {
            const type = opt.getAttribute('data-bg');
            if (type === 'default') {
                chatMessages.style.backgroundImage = '';
                chatMessages.classList.remove('bg-gradient');
                localStorage.setItem('chatBackground', 'default');
                modal.style.display = 'none';
            } else if (type === 'gradient') {
                chatMessages.classList.add('bg-gradient');
                chatMessages.style.backgroundImage = '';
                localStorage.setItem('chatBackground', 'gradient');
                modal.style.display = 'none';
            } else if (type === 'url') {
                bgUrlDiv.style.display = 'flex';
            }
        });
    });
    
    applyUrlBtn.addEventListener('click', () => {
        const url = document.getElementById('bgImageUrl').value.trim();
        if (url) {
            chatMessages.style.backgroundImage = `url('${url}')`;
            chatMessages.classList.remove('bg-gradient');
            localStorage.setItem('chatBackground', `url('${url}')`);
            modal.style.display = 'none';
            bgUrlDiv.style.display = 'none';
            document.getElementById('bgImageUrl').value = '';
        }
    });
}

function resetLayout() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.remove('collapsed');
    localStorage.removeItem('sidebarCollapsed');
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.style.backgroundImage = '';
    chatMessages.classList.remove('bg-gradient');
    localStorage.removeItem('chatBackground');
    alert('تم استعادة المظهر الطبيعي');
}

function initSidebarToggle() {
    const toggleBtn = document.getElementById('sidebarToggleBtn');
    const sidebar = document.getElementById('sidebar');
    const isCollapsed = localStorage.getItem('sidebarCollapsed') === 'true';
    if (isCollapsed && window.innerWidth > 768) {
        sidebar.classList.add('collapsed');
        document.body.classList.add('has-collapsed');
    }
    toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        sidebar.classList.toggle('collapsed');
        document.body.classList.toggle('has-collapsed');
        localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));
    });
}

function loadData() {
    const saved = localStorage.getItem('globalChatPro');
    if (saved) {
        const data = JSON.parse(saved);
        conversations = data.conversations || [];
        currentConversationId = data.currentConversationId;
    }
    const userName = localStorage.getItem('userName') || 'زائر';
    document.getElementById('userName').innerText = userName;
    if (!conversations.length) newConversation();
    else if (currentConversationId) loadConversation(currentConversationId);
    else loadConversation(conversations[0].id);
    renderConversationsList();
}

function setupEventListeners() {
    document.getElementById('newChatBtn').addEventListener('click', newConversation);
    document.getElementById('sendBtn').addEventListener('click', sendMessage);
    document.getElementById('messageInput').addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
    document.getElementById('resetLayoutBtn').addEventListener('click', resetLayout);
    document.getElementById('userInfoBtn').addEventListener('click', () => alert('🔒 النسخة التجريبية - حساب المستخدم غير مفعل'));
}

// بدء التطبيق
loadData();
setupEventListeners();
initBackgroundSettings();
initSidebarToggle();
