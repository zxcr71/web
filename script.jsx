class ChatApp {
  constructor() {
    this.currentUser = null
    this.users = JSON.parse(localStorage.getItem("chatUsers") || "[]")
    this.messages = JSON.parse(localStorage.getItem("chatMessages") || "[]")
    this.onlineUsers = new Set()
    this.currentChat = "global"
    this.privateChats = new Map()

    this.initializeEventListeners()
    this.loadEmojiPicker()

    // Simulate real-time updates
    setInterval(() => this.simulateActivity(), 5000)
  }

  initializeEventListeners() {
    // Auth form switching
    document.getElementById("show-register").addEventListener("click", () => {
      this.switchAuthForm("register")
    })

    document.getElementById("show-login").addEventListener("click", () => {
      this.switchAuthForm("login")
    })

    // Auth buttons
    document.getElementById("login-btn").addEventListener("click", () => {
      this.handleLogin()
    })

    document.getElementById("register-btn").addEventListener("click", () => {
      this.handleRegister()
    })

    // Chat functionality
    document.getElementById("logout-btn").addEventListener("click", () => {
      this.handleLogout()
    })

    document.getElementById("send-btn").addEventListener("click", () => {
      this.sendMessage()
    })

    document.getElementById("message-input").addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        this.sendMessage()
      }
    })

    // Emoji picker
    document.querySelector(".emoji-btn").addEventListener("click", () => {
      this.toggleEmojiPicker()
    })

    // Tab switching
    document.getElementById("global-tab").addEventListener("click", () => {
      this.switchToGlobalChat()
    })

    document.getElementById("private-tab").addEventListener("click", () => {
      this.switchToPrivateChats()
    })

    // Close emoji picker when clicking outside
    document.addEventListener("click", (e) => {
      const emojiPicker = document.getElementById("emoji-picker")
      const emojiBtn = document.querySelector(".emoji-btn")

      if (!emojiPicker.contains(e.target) && !emojiBtn.contains(e.target)) {
        emojiPicker.classList.add("hidden")
      }
    })
  }

  switchAuthForm(form) {
    const loginForm = document.getElementById("login-form")
    const registerForm = document.getElementById("register-form")

    if (form === "register") {
      loginForm.classList.remove("active")
      registerForm.classList.add("active")
    } else {
      registerForm.classList.remove("active")
      loginForm.classList.add("active")
    }
  }

  hashPassword(password) {
    // Simple hash function for demo - use proper encryption in production
    let hash = 0
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return hash.toString()
  }

  handleRegister() {
    const username = document.getElementById("register-username").value.trim()
    const password = document.getElementById("register-password").value
    const confirmPassword = document.getElementById("confirm-password").value

    if (!username || !password || !confirmPassword) {
      this.showNotification("Please fill in all fields", "error")
      return
    }

    if (password !== confirmPassword) {
      this.showNotification("Passwords do not match", "error")
      return
    }

    if (password.length < 6) {
      this.showNotification("Password must be at least 6 characters", "error")
      return
    }

    // Check if username already exists
    if (this.users.find((user) => user.username === username)) {
      this.showNotification("Username already exists", "error")
      return
    }

    // Create new user
    const newUser = {
      id: Date.now().toString(),
      username: username,
      password: this.hashPassword(password),
      createdAt: new Date().toISOString(),
    }

    this.users.push(newUser)
    localStorage.setItem("chatUsers", JSON.stringify(this.users))

    this.showNotification("Account created successfully!", "success")
    this.switchAuthForm("login")

    // Auto-fill login form
    document.getElementById("login-username").value = username
  }

  handleLogin() {
    const username = document.getElementById("login-username").value.trim()
    const password = document.getElementById("login-password").value

    if (!username || !password) {
      this.showNotification("Please fill in all fields", "error")
      return
    }

    const user = this.users.find((u) => u.username === username && u.password === this.hashPassword(password))

    if (!user) {
      this.showNotification("Invalid username or password", "error")
      return
    }

    this.currentUser = user
    this.showChatApp()
    this.loadMessages()
    this.updateOnlineUsers()

    this.showNotification(`Welcome back, ${username}!`, "success")
  }

  handleLogout() {
    this.currentUser = null
    this.onlineUsers.clear()
    document.getElementById("auth-screen").classList.remove("hidden")
    document.getElementById("chat-app").classList.add("hidden")

    // Clear form fields
    document.getElementById("login-username").value = ""
    document.getElementById("login-password").value = ""

    this.showNotification("Logged out successfully", "success")
  }

  showChatApp() {
    document.getElementById("auth-screen").classList.add("hidden")
    document.getElementById("chat-app").classList.remove("hidden")
    document.getElementById("current-username").textContent = this.currentUser.username

    // Add current user to online users
    this.onlineUsers.add(this.currentUser.username)
  }

  sendMessage() {
    const messageInput = document.getElementById("message-input")
    const messageText = messageInput.value.trim()

    if (!messageText) return

    const message = {
      id: Date.now().toString(),
      text: messageText,
      username: this.currentUser.username,
      userId: this.currentUser.id,
      timestamp: new Date().toISOString(),
      chatType: this.currentChat,
      status: "sent",
    }

    this.messages.push(message)
    localStorage.setItem("chatMessages", JSON.stringify(this.messages))

    this.displayMessage(message)
    messageInput.value = ""

    // Simulate message delivery
    setTimeout(() => {
      message.status = "delivered"
      this.updateMessageStatus(message.id, "delivered")
    }, 1000)

    // Simulate message read
    setTimeout(() => {
      message.status = "read"
      this.updateMessageStatus(message.id, "read")
    }, 3000)

    // Auto-scroll to bottom
    this.scrollToBottom()
  }

  displayMessage(message) {
    const messagesContainer = document.getElementById("messages-container")
    const welcomeMessage = messagesContainer.querySelector(".welcome-message")

    if (welcomeMessage) {
      welcomeMessage.remove()
    }

    const messageElement = document.createElement("div")
    messageElement.className = `message ${message.userId === this.currentUser.id ? "own" : ""}`
    messageElement.dataset.messageId = message.id

    const messageTime = new Date(message.timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })

    messageElement.innerHTML = `
            <div class="message-content">
                <div class="message-info">
                    <span class="message-username">${message.username}</span>
                    <span class="message-time">${messageTime}</span>
                </div>
                <div class="message-bubble">
                    <div class="message-text">${this.escapeHtml(message.text)}</div>
                </div>
                ${
                  message.userId === this.currentUser.id
                    ? `
                    <div class="message-status ${message.status}">
                        <i class="fas fa-check${message.status === "read" ? "-double" : ""}"></i>
                        ${message.status}
                    </div>
                `
                    : ""
                }
            </div>
        `

    messagesContainer.appendChild(messageElement)
  }

  updateMessageStatus(messageId, status) {
    const messageElement = document.querySelector(`[data-message-id="${messageId}"]`)
    if (messageElement) {
      const statusElement = messageElement.querySelector(".message-status")
      if (statusElement) {
        statusElement.className = `message-status ${status}`
        statusElement.innerHTML = `
                    <i class="fas fa-check${status === "read" ? "-double" : ""}"></i>
                    ${status}
                `
      }
    }
  }

  loadMessages() {
    const messagesContainer = document.getElementById("messages-container")
    messagesContainer.innerHTML = ""

    const globalMessages = this.messages.filter((msg) => msg.chatType === "global")

    if (globalMessages.length === 0) {
      messagesContainer.innerHTML = `
                <div class="welcome-message">
                    <i class="fas fa-comments"></i>
                    <h3>Welcome to macOS Chat!</h3>
                    <p>Start chatting with users around the world</p>
                </div>
            `
    } else {
      globalMessages.forEach((message) => {
        this.displayMessage(message)
      })
      this.scrollToBottom()
    }
  }

  scrollToBottom() {
    const messagesContainer = document.getElementById("messages-container")
    messagesContainer.scrollTop = messagesContainer.scrollHeight
  }

  toggleEmojiPicker() {
    const emojiPicker = document.getElementById("emoji-picker")
    emojiPicker.classList.toggle("hidden")
  }

  loadEmojiPicker() {
    const emojiGrid = document.querySelector(".emoji-grid")
    const emojis = emojiGrid.querySelectorAll(".emoji")

    emojis.forEach((emoji) => {
      emoji.addEventListener("click", () => {
        const messageInput = document.getElementById("message-input")
        messageInput.value += emoji.textContent
        messageInput.focus()
        document.getElementById("emoji-picker").classList.add("hidden")
      })
    })
  }

  updateOnlineUsers() {
    const usersList = document.getElementById("users-list")
    usersList.innerHTML = ""

    // Add some demo online users
    const demoUsers = ["Alice", "Bob", "Charlie", "Diana"]
    demoUsers.forEach((username) => {
      if (username !== this.currentUser.username) {
        this.onlineUsers.add(username)
      }
    })

    this.onlineUsers.forEach((username) => {
      const userElement = document.createElement("div")
      userElement.className = "user-item"
      userElement.innerHTML = `
                <div class="user-avatar">
                    <i class="fas fa-user"></i>
                </div>
                <span class="username">${username}</span>
            `

      if (username !== this.currentUser.username) {
        userElement.addEventListener("click", () => {
          this.startPrivateChat(username)
        })
      }

      usersList.appendChild(userElement)
    })
  }

  startPrivateChat(username) {
    this.showNotification(`Private chat with ${username} - Coming soon!`, "info")
  }

  switchToGlobalChat() {
    document.getElementById("global-tab").classList.add("active")
    document.getElementById("private-tab").classList.remove("active")
    document.getElementById("current-chat-name").textContent = "Global Chat"
    document.querySelector(".chat-title i").className = "fas fa-globe"

    this.currentChat = "global"
    this.loadMessages()
  }

  switchToPrivateChats() {
    document.getElementById("private-tab").classList.add("active")
    document.getElementById("global-tab").classList.remove("active")

    this.showNotification("Private chats - Coming soon!", "info")
  }

  simulateActivity() {
    if (!this.currentUser) return

    // Randomly add/remove online users
    const demoUsers = ["Alice", "Bob", "Charlie", "Diana", "Eve", "Frank"]
    const randomUser = demoUsers[Math.floor(Math.random() * demoUsers.length)]

    if (Math.random() > 0.5) {
      this.onlineUsers.add(randomUser)
    } else {
      this.onlineUsers.delete(randomUser)
    }

    this.updateOnlineUsers()

    // Occasionally simulate incoming messages
    if (Math.random() > 0.8) {
      this.simulateIncomingMessage()
    }
  }

  simulateIncomingMessage() {
    const demoUsers = ["Alice", "Bob", "Charlie", "Diana"]
    const demoMessages = [
      "Hey everyone! 👋",
      "How is everyone doing today?",
      "Just finished a great project!",
      "Anyone up for a chat?",
      "Beautiful day today! ☀️",
      "Working on something exciting 🚀",
    ]

    const randomUser = demoUsers[Math.floor(Math.random() * demoUsers.length)]
    const randomMessage = demoMessages[Math.floor(Math.random() * demoMessages.length)]

    const message = {
      id: Date.now().toString() + Math.random(),
      text: randomMessage,
      username: randomUser,
      userId: "demo-" + randomUser,
      timestamp: new Date().toISOString(),
      chatType: "global",
      status: "delivered",
    }

    this.messages.push(message)
    localStorage.setItem("chatMessages", JSON.stringify(this.messages))

    if (this.currentChat === "global") {
      this.displayMessage(message)
      this.scrollToBottom()
    }
  }

  showNotification(message, type = "info") {
    // Create notification element
    const notification = document.createElement("div")
    notification.className = `notification ${type}`
    notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === "error" ? "#ff453a" : type === "success" ? "#34c759" : "#007aff"};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
            z-index: 10000;
            animation: slideInRight 0.3s ease-out;
            max-width: 300px;
            font-size: 14px;
        `

    notification.textContent = message
    document.body.appendChild(notification)

    // Add animation styles
    const style = document.createElement("style")
    style.textContent = `
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
        `
    document.head.appendChild(style)

    // Remove notification after 3 seconds
    setTimeout(() => {
      notification.style.animation = "slideInRight 0.3s ease-out reverse"
      setTimeout(() => {
        if (notification.parentNode) {
          notification.parentNode.removeChild(notification)
        }
      }, 300)
    }, 3000)
  }

  escapeHtml(text) {
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }
}

// Initialize the chat app when the page loads
document.addEventListener("DOMContentLoaded", () => {
  new ChatApp()
})
