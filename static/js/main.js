// State Management
let releaseNotes = [];
let selectedNotes = [];
let searchQuery = "";

// DOM Elements
const btnRefresh = document.getElementById('btn-refresh');
const refreshIcon = document.getElementById('refresh-icon');
const searchInput = document.getElementById('search-input');
const clearSearch = document.getElementById('clear-search');
const feedLoader = document.getElementById('feed-loader');
const notesContainer = document.getElementById('notes-container');
const emptyState = document.getElementById('empty-state');
const statusContainer = document.getElementById('status-container');

// Composer DOM Elements
const tweetTextarea = document.getElementById('tweet-text');
const charCountSpan = document.getElementById('char-count');
const toggleIncludeLink = document.getElementById('include-link');
const toggleIncludeHashtags = document.getElementById('include-hashtags');
const btnTweet = document.getElementById('btn-tweet');
const btnClearComposer = document.getElementById('btn-clear-composer');

// Init
document.addEventListener('DOMContentLoaded', () => {
    fetchReleaseNotes();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh Button
    btnRefresh.addEventListener('click', fetchReleaseNotes);
    
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        clearSearch.style.display = searchQuery ? 'block' : 'none';
        filterAndRenderNotes();
    });
    
    // Clear search
    clearSearch.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearch.style.display = 'none';
        filterAndRenderNotes();
        searchInput.focus();
    });
    
    // Composer Settings
    toggleIncludeLink.addEventListener('change', updateTweetText);
    toggleIncludeHashtags.addEventListener('change', updateTweetText);
    
    // Manual Edit of Tweet Text
    tweetTextarea.addEventListener('input', () => {
        updateCharCount(tweetTextarea.value.length);
    });
    
    // Tweet Actions
    btnTweet.addEventListener('click', postTweet);
    btnClearComposer.addEventListener('click', clearComposer);
}

// Fetch Release Notes from API
async function fetchReleaseNotes() {
    // Show Loader
    feedLoader.style.display = 'flex';
    notesContainer.style.display = 'none';
    emptyState.style.display = 'none';
    refreshIcon.classList.add('spinning');
    btnRefresh.disabled = true;
    
    try {
        const response = await fetch('/api/release-notes');
        const data = await response.json();
        
        if (data.status === 'success') {
            releaseNotes = data.notes;
            showStatus(`Successfully loaded ${data.count} release notes.`, 'success');
            filterAndRenderNotes();
        } else {
            throw new Error(data.message || 'Failed to fetch release notes.');
        }
    } catch (error) {
        console.error('Error fetching release notes:', error);
        showStatus(`Error: ${error.message}. Please try again later.`, 'danger');
        feedLoader.style.display = 'none';
        emptyState.style.display = 'flex';
    } finally {
        refreshIcon.classList.remove('spinning');
        btnRefresh.disabled = false;
    }
}

// Show Alerts/Notifications
function showStatus(message, type) {
    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    
    let iconClass = 'fa-circle-info';
    if (type === 'success') iconClass = 'fa-circle-check';
    if (type === 'danger') iconClass = 'fa-triangle-exclamation';
    
    alert.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span>${message}</span>
    `;
    
    statusContainer.appendChild(alert);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        alert.style.opacity = '0';
        alert.style.transform = 'translateY(-10px)';
        alert.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        setTimeout(() => alert.remove(), 300);
    }, 4000);
}

// Filter and Render Cards
function filterAndRenderNotes() {
    const filtered = releaseNotes.filter(note => {
        const titleMatch = note.title.toLowerCase().includes(searchQuery);
        const contentMatch = note.content.toLowerCase().includes(searchQuery);
        return titleMatch || contentMatch;
    });
    
    feedLoader.style.display = 'none';
    
    if (filtered.length === 0) {
        notesContainer.style.display = 'none';
        emptyState.style.display = 'flex';
        return;
    }
    
    emptyState.style.display = 'none';
    notesContainer.style.display = 'flex';
    notesContainer.innerHTML = '';
    
    filtered.forEach(note => {
        const card = createNoteCard(note);
        notesContainer.appendChild(card);
    });
}

// Helper: Determine Update Category
function detectCategory(note) {
    const text = (note.title + ' ' + note.content).toLowerCase();
    
    if (text.includes('deprecat') || text.includes('end of support') || text.includes('removal')) {
        return { name: 'Deprecation', class: 'deprecation' };
    }
    if (text.includes('feature') || text.includes('introduce') || text.includes('new support') || text.includes('preview') || text.includes('general availability')) {
        return { name: 'Feature', class: 'feature' };
    }
    if (text.includes('change') || text.includes('modify') || text.includes('update') || text.includes('rename') || text.includes('improve')) {
        return { name: 'Change', class: 'change' };
    }
    return { name: 'Update', class: 'general' };
}

// Create a Card Element for each Release Note
function createNoteCard(note) {
    const card = document.createElement('article');
    card.className = 'release-card';
    card.dataset.id = note.id;
    
    const cat = detectCategory(note);
    
    // Format Date
    let formattedDate = 'Unknown Date';
    if (note.date) {
        try {
            formattedDate = new Date(note.date).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch (e) {
            formattedDate = note.date;
        }
    }
    
    const isChecked = selectedNotes.some(sn => sn.id === note.id);
    
    card.innerHTML = `
        <div class="release-select">
            <label class="checkbox-container">
                <input type="checkbox" class="note-checkbox" ${isChecked ? 'checked' : ''}>
                <span class="checkmark"></span>
            </label>
        </div>
        <div class="release-details">
            <div class="release-meta">
                <span class="release-date">${formattedDate}</span>
                <span class="badge badge-${cat.class}">${cat.name}</span>
            </div>
            <h2 class="release-title">${note.title}</h2>
            <div class="release-html">${note.content}</div>
            
            <div class="release-actions">
                <button class="btn btn-outline btn-sm btn-quick-tweet">
                    <i class="fa-brands fa-x-twitter"></i> Tweet this
                </button>
                <button class="btn btn-outline btn-sm btn-copy">
                    <i class="fa-solid fa-copy"></i> Copy Link
                </button>
            </div>
        </div>
    `;
    
    // Checkbox toggling handler
    const checkbox = card.querySelector('.note-checkbox');
    checkbox.addEventListener('change', () => {
        toggleNoteSelection(note, checkbox.checked);
    });
    
    // Individual Card Tweet Button
    card.querySelector('.btn-quick-tweet').addEventListener('click', () => {
        tweetIndividualNote(note);
    });
    
    // Copy Link Button
    card.querySelector('.btn-copy').addEventListener('click', () => {
        navigator.clipboard.writeText(note.link || window.location.href);
        showStatus('Link copied to clipboard!', 'success');
    });
    
    return card;
}

// Toggle selection state
function toggleNoteSelection(note, isSelected) {
    if (isSelected) {
        if (!selectedNotes.some(sn => sn.id === note.id)) {
            selectedNotes.push(note);
        }
    } else {
        selectedNotes = selectedNotes.filter(sn => sn.id !== note.id);
    }
    updateTweetText();
}

// Update Tweet Composer text area based on selections
function updateTweetText() {
    if (selectedNotes.length === 0) {
        tweetTextarea.value = '';
        updateCharCount(0);
        return;
    }
    
    let text = "";
    if (selectedNotes.length === 1) {
        // Single update: full title and brief mention
        const note = selectedNotes[0];
        text = `BigQuery Update: ${note.title}`;
    } else {
        // Multiple updates: summary list
        text = `Google Cloud BigQuery Updates:\n`;
        selectedNotes.forEach((note, idx) => {
            text += `\n• ${note.title}`;
        });
    }
    
    // Append tags and link options
    const hashtags = toggleIncludeHashtags.checked ? " #BigQuery #GoogleCloud #GCP" : "";
    
    // Get link from note(s)
    let linksStr = "";
    if (toggleIncludeLink.checked) {
        if (selectedNotes.length === 1) {
            linksStr = `\n\nInfo: ${selectedNotes[0].link}`;
        } else {
            // Include link to release notes feed or general release notes page
            linksStr = `\n\nRelease notes: https://cloud.google.com/bigquery/docs/release-notes`;
        }
    }
    
    let fullText = text + linksStr + hashtags;
    
    // Max characters check
    if (fullText.length > 280) {
        // If it's too long, let's try to smart truncate the main body
        const overhead = linksStr.length + hashtags.length;
        const availableSpace = 280 - overhead - 4; // 4 characters for "..."
        
        if (selectedNotes.length === 1) {
            text = `BigQuery Update: ${selectedNotes[0].title.substring(0, availableSpace)}...`;
        } else {
            // Truncate list
            let listText = `Google Cloud BigQuery Updates:`;
            for (let i = 0; i < selectedNotes.length; i++) {
                const item = `\n• ${selectedNotes[i].title}`;
                if ((listText + item).length > availableSpace) {
                    listText += `\n• ...and more.`;
                    break;
                }
                listText += item;
            }
            text = listText;
        }
        fullText = text + linksStr + hashtags;
    }
    
    tweetTextarea.value = fullText;
    updateCharCount(fullText.length);
}

// Update character counter UI
function updateCharCount(length) {
    charCountSpan.textContent = length;
    
    if (length > 280) {
        charCountSpan.parentElement.className = 'char-counter danger';
    } else if (length > 250) {
        charCountSpan.parentElement.className = 'char-counter warning';
    } else {
        charCountSpan.parentElement.className = 'char-counter';
    }
}

// Tweet an individual release note card immediately
function tweetIndividualNote(note) {
    const text = `BigQuery Update: ${note.title}`;
    const link = note.link ? `\n\nInfo: ${note.link}` : "";
    const tags = " #BigQuery #GoogleCloud";
    
    let tweetContent = text + link + tags;
    if (tweetContent.length > 280) {
        const space = 280 - link.length - tags.length - 4;
        tweetContent = `BigQuery Update: ${note.title.substring(0, space)}...` + link + tags;
    }
    
    openTwitterIntent(tweetContent);
}

// Open Twitter web intent
function openTwitterIntent(text) {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer,width=550,height=420');
}

// Post composite tweet from composer
function postTweet() {
    const content = tweetTextarea.value.trim();
    if (!content) {
        showStatus('Please select updates or type text to tweet first!', 'danger');
        return;
    }
    
    if (content.length > 280) {
        showStatus('Tweet text exceeds the 280-character limit!', 'danger');
        return;
    }
    
    openTwitterIntent(content);
}

// Clear all selected notes and composer
function clearComposer() {
    selectedNotes = [];
    
    // Uncheck all checkboxes on page
    const checkboxes = document.querySelectorAll('.note-checkbox');
    checkboxes.forEach(cb => cb.checked = false);
    
    updateTweetText();
    showStatus('Tweet composer cleared.', 'success');
}
