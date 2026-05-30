// 1. Configuration Settings
const SUPABASE_URL = "https://fphhizjvauzodwbidrvg.supabase.co"; 
const SUPABASE_ANON_KEY = "sb_publishable_Y47B1bc9_KLasBcqGgCJdg_ziUcFUtp"; 
const GROUP_PASSWORD = "GATB_2024*"; // Adjust to your preferred password

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Make password accessible to the inline HTML scripts safely
window.SECRET_PASSWORD = GROUP_PASSWORD;

// Active tracking states globally synced
window.currentFilter = 'ALL';
window.allMemoriesList = [];
window.activeMemoryId = null;
window.currentSortOrder = 'NEWEST'; // Tracks chronological sorting order

// 2. Fetch Layout Data and Process Album Trackers
async function fetchMemories() {
    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = ""; 

    const { data: memories, error } = await supabaseClient
        .from('gallery')
        .select('*')
        .order('date', { ascending: false });

    if (error) {
        console.error("Error fetching gallery data:", error.message);
        grid.innerHTML = `<p style="color: red; text-align: center; margin-top: 20px;">Failed to load system archives.</p>`;
        return;
    }

    window.allMemoriesList = memories;
    
    // Dynamically rebuild Album navigation filters & form fields selection options
    buildAlbumFilters(memories);
    
    // Render out images matching the active filtered index choice
    renderGalleryView();
}

// 3. Render Grid System with Timeline Date Groupings & Chronological Sorting
function renderGalleryView() {
    const grid = document.getElementById('galleryGrid');
    grid.innerHTML = "";

    const filteredItems = window.currentFilter === 'ALL' 
        ? window.allMemoriesList 
        : window.allMemoriesList.filter(item => item.album === window.currentFilter);

    if (filteredItems.length === 0) {
        grid.innerHTML = `<p style="text-align: center; color: var(--text-muted); grid-column: 1/-1; padding: 40px 0;">No memories found inside this album folder.</p>`;
        return;
    }

    window.currentMemories = filteredItems;

    // Group elements by date string keys
    const groupedMemories = {};
    filteredItems.forEach((item) => {
        const rawDate = item.date || 'Undated';
        if (!groupedMemories[rawDate]) {
            groupedMemories[rawDate] = [];
        }
        groupedMemories[rawDate].push(item);
    });

    // Sort the date sections based on the selected dropdown order state
    const sortedDateKeys = Object.keys(groupedMemories).sort((a, b) => {
        if (window.currentSortOrder === 'NEWEST') {
            return new Date(b) - new Date(a); // Recent dates first
        } else {
            return new Date(a) - new Date(b); // Oldest dates first
        }
    });

    // Loop through sorted grouped dates to generate phone-style headers
    sortedDateKeys.forEach(dateKey => {
        // Create full-width timeline row title banner
        const dateSectionHeader = document.createElement('div');
        dateSectionHeader.className = 'timeline-header';
        dateSectionHeader.innerText = formatDate(dateKey);
        grid.appendChild(dateSectionHeader);

        // Create inner collection wrapper block for that specific group
        const groupWrapper = document.createElement('div');
        groupWrapper.className = 'timeline-group-wrapper';

        groupedMemories[dateKey].forEach((item) => {
            // Find global position of the object array item to match standard lightboxes indexes mapping tracking
            const globalIndex = window.currentMemories.findIndex(m => m.id === item.id);

            const card = document.createElement('div');
            card.classList.add('gallery-card');
            
            card.onclick = () => {
                openLightbox(globalIndex, item.id);
            };

            card.innerHTML = `
                <img src="${item.image_url}" alt="Scrapbook Snapshot">
            `;
            groupWrapper.appendChild(card);
        });

        grid.appendChild(groupWrapper);
    });
}

// 4. Generate Dynamically Populated Album Button Control Tabs & Select Fields
function buildAlbumFilters(memories) {
    const filterBar = document.getElementById('filterBar');
    const albumSelect = document.getElementById('albumSelect');
    const editAlbumSelect = document.getElementById('editAlbumSelect');
    
    const albumSet = new Set();
    memories.forEach(item => {
        if (item.album) albumSet.add(item.album.trim());
    });
    
    // Remove "General Archive" from the unique set if it exists to avoid duplication
    albumSet.delete("General Archive");
    const uniqueAlbums = Array.from(albumSet).sort();

    // Reconstruct the Top Filter Bar Buttons
    filterBar.innerHTML = `<button class="filter-btn ${window.currentFilter === 'ALL' ? 'active' : ''}" onclick="filterGallery('ALL')">All Photos</button>`;
    
    // Add explicitly managed General Archive tab right after "All Photos"
    const generalBtn = document.createElement('button');
    generalBtn.className = `filter-btn ${window.currentFilter === 'General Archive' ? 'active' : ''}`;
    generalBtn.innerText = 'General Archive';
    generalBtn.onclick = () => filterGallery('General Archive');
    filterBar.appendChild(generalBtn);

    uniqueAlbums.forEach(albumName => {
        const btn = document.createElement('button');
        btn.className = `filter-btn ${window.currentFilter === albumName ? 'active' : ''}`;
        btn.innerText = albumName;
        btn.onclick = () => filterGallery(albumName);
        filterBar.appendChild(btn);
    });

    // BUG FIX: Value is now consistently "General Archive" matching your layout setup
    const selectOptionsHTML = `
        <option value="General Archive">General Archive</option>
        ${uniqueAlbums.map(name => `<option value="${name}">${name}</option>`).join('')}
        <option value="NEW_ALBUM">+ Create New Album...</option>
    `;

    albumSelect.innerHTML = selectOptionsHTML;
    editAlbumSelect.innerHTML = selectOptionsHTML;
}

function filterGallery(albumName) {
    window.currentFilter = albumName;
    const buttons = document.querySelectorAll('.filter-btn');
    buttons.forEach(btn => {
        if(btn.innerText === albumName || (albumName === 'ALL' && btn.innerText === 'All Photos')) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    renderGalleryView();
}

// Triggered when changing the order selection dropdown mechanism
function handleChronologicalSortChange(selectElement) {
    window.currentSortOrder = selectElement.value;
    renderGalleryView();
}

// Universal Toggle Controller for handling custom text fields in dynamic selections
function toggleNewAlbumField(selectId, inputId) {
    const select = document.getElementById(selectId);
    const customInput = document.getElementById(inputId);
    if (select.value === 'NEW_ALBUM') {
        customInput.style.display = 'block';
        customInput.required = true;
    } else {
        customInput.style.display = 'none';
        customInput.required = false;
    }
}

// 5. Bulk Photo Submissions Pipeline Processing Execution Pipeline
document.getElementById('uploadForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const enteredPassword = document.getElementById('groupPassword').value;
    const date = document.getElementById('memoryDate').value;
    const description = document.getElementById('memoryDesc').value;
    const fileInput = document.getElementById('memoryImage');
    const files = fileInput.files;
    const submitBtn = e.target.querySelector('.btn-submit');

    const select = document.getElementById('albumSelect');
    let targetedAlbum = select.value;
    if (targetedAlbum === 'NEW_ALBUM') {
        targetedAlbum = document.getElementById('newAlbumInput').value.trim();
    }

    if (enteredPassword !== GROUP_PASSWORD) {
        alert("Incorrect code! Access denied.");
        return;
    }

    if (files.length === 0) {
        alert("Select photos to process.");
        return;
    }

    submitBtn.disabled = true;
    let successCount = 0;

    for (let i = 0; i < files.length; i++) {
        const currentFile = files[i];
        submitBtn.innerText = `Saving ${i + 1} of ${files.length}... ⏳`;

        try {
            const fileExtension = currentFile.name.split('.').pop();
            const fileName = `${Date.now()}_${i}.${fileExtension}`; 
            
            const { data: uploadData, error: uploadError } = await supabaseClient.storage
                .from('photos')
                .upload(fileName, currentFile);

            if (uploadError) throw new Error("Storage Error: " + uploadError.message);

            const { data: urlData } = supabaseClient.storage
                .from('photos')
                .getPublicUrl(fileName);
                
            const imageUrl = urlData.publicUrl;

            const { error: insertError } = await supabaseClient
                .from('gallery')
                .insert([{ date, description, image_url: imageUrl, album: targetedAlbum }]);

            if (insertError) throw new Error("Database Error: " + insertError.message);
            
            successCount++;

        } catch (err) {
            console.error(err);
        }
    }

    alert(`Successfully processed! 🎉 Added ${successCount} photos into "${targetedAlbum}".`);
    closeUploadModal();
    document.getElementById('uploadForm').reset();
    document.getElementById('newAlbumInput').style.display = 'none';
    fetchMemories(); 
    
    submitBtn.innerText = "Upload Memory ✨";
    submitBtn.disabled = false;
});

// 6. Modern Custom Edit Modal Integration Engine
function openEditModal(id) {
    const item = window.allMemoriesList.find(m => m.id == id);
    if (!item) return;

    document.getElementById('editMemoryId').value = id;
    document.getElementById('editMemoryDesc').value = item.description || '';
    
    // BUG FIX: Fallback matches exactly "General Archive" now
    document.getElementById('editAlbumSelect').value = item.album || 'General Archive';
    
    document.getElementById('editGroupPassword').value = "";
    document.getElementById('editNewAlbumInput').style.display = 'none';
    document.getElementById('editNewAlbumInput').value = "";
    
    document.getElementById('editModal').style.display = 'flex';
    document.getElementById('editModal').style.zIndex = '1200'; 
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

// Handle Form Submission for Edit Operations
document.getElementById('editForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('editMemoryId').value;
    const password = document.getElementById('editGroupPassword').value;
    const newDescription = document.getElementById('editMemoryDesc').value;
    
    const select = document.getElementById('editAlbumSelect');
    let targetedAlbum = select.value;
    if (targetedAlbum === 'NEW_ALBUM') {
        targetedAlbum = document.getElementById('editNewAlbumInput').value.trim();
    }

    if (password !== GROUP_PASSWORD) {
        alert("Incorrect password! Changes denied.");
        return;
    }

    try {
        const { error } = await supabaseClient
            .from('gallery')
            .update({ 
                description: newDescription,
                album: targetedAlbum 
            })
            .eq('id', id);

        if (error) throw error;

        alert("Memory updated successfully! ✏️");
        closeEditModal();
        closeLightbox();
        fetchMemories(); 
    } catch (err) {
        alert("Failed to update resource: " + err.message);
    }
});

// Global bridge method to verify passcodes
async function verifyGroupPassword(enteredValue) {
    return enteredValue === GROUP_PASSWORD;
}

// 7. Delete Feature
async function deleteMemory(id) {
    const item = window.allMemoriesList.find(m => m.id == id);
    if (!item) return;

    try {
        const imageUrl = item.image_url;
        const urlParts = imageUrl.split('/');
        const fileName = urlParts[urlParts.length - 1];

        const { error: storageError } = await supabaseClient.storage
            .from('photos')
            .remove([fileName]);

        if (storageError) console.warn("Storage deletion warning:", storageError.message);

        const { error: dbError } = await supabaseClient
            .from('gallery')
            .delete()
            .eq('id', id);

        if (dbError) throw dbError;

        alert("Memory permanently deleted! 🗑️");
        fetchMemories(); 
    } catch (err) {
        alert("Failed to delete memory: " + err.message);
    }
}

// 8. Interface Overlays Toggles Mechanics Control Controllers
function openUploadModal() { document.getElementById('uploadModal').style.display = 'flex'; }
function closeUploadModal() { document.getElementById('uploadModal').style.display = 'none'; }

function openLightbox(index, id) {
    const item = window.currentMemories[index];
    const lightboxContainer = document.getElementById('lightbox');
    
    document.getElementById('lightboxImg').src = item.image_url;
    document.getElementById('lightboxDate').innerText = formatDate(item.date);
    
    // BUG FIX: Text string fallback matches target folder label safely
    document.getElementById('lightboxAlbum').innerText = `📁 Album: ${item.album ? item.album : 'General Archive'}`;
    document.getElementById('lightboxText').innerText = item.description || '';
    
    window.activeMemoryId = id; 
    
    lightboxContainer.style.display = 'flex';
}

function closeLightbox() { document.getElementById('lightbox').style.display = 'none'; }

function formatDate(dateString) {
    if (dateString === 'Undated') return 'Undated Memories';
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
}

// Expose elements globally to connect with frame bindings
window.openUploadModal = openUploadModal;
window.closeUploadModal = closeUploadModal;
window.openEditModal = openEditModal;
window.closeEditModal = closeEditModal;
window.deleteMemory = deleteMemory;
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;
window.filterGallery = filterGallery;
window.toggleNewAlbumField = toggleNewAlbumField;
window.verifyGroupPassword = verifyGroupPassword;
window.handleChronologicalSortChange = handleChronologicalSortChange;

fetchMemories();