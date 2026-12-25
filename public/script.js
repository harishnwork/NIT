const portalPanel = document.getElementById('portalPanel');
const selectedSubject = document.getElementById('selectedSubject');
const loginButton = document.getElementById('loginButton');
const browseButton = document.getElementById('browseButton');

const logger = {
  error: (...args) => globalThis.console?.['error']?.(...args),
};

const showStudentPortal = () => {
  if (!portalPanel) return;
  portalPanel.hidden = false;
  portalPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

if (loginButton) {
  loginButton.addEventListener('click', () => {
    window.location.href = '/login';
  });
}

if (browseButton) {
  browseButton.addEventListener('click', () => {
    const subjectSection = document.getElementById('subjects');
    if (subjectSection) {
      subjectSection.scrollIntoView({ behavior: 'smooth' });
    }
  });
}

document.querySelectorAll('.subject-card').forEach((card) => {
  card.addEventListener('click', () => {
    const subject = card.dataset.subject || 'Machine Learning';
    if (selectedSubject) selectedSubject.textContent = subject;
    showStudentPortal();
  });
});

const roleOptions = document.querySelectorAll('.role-option');
const selectedRoleInput = document.getElementById('selectedRole');
const userIdInput = document.getElementById('userId');
const passwordInput = document.getElementById('password');
const authForm = document.getElementById('roleLoginForm');

const applyDemoCredentials = (role) => {
  if (!userIdInput || !passwordInput) return;

  if (role === 'Student') {
    userIdInput.value = 'NIT2025001';
    passwordInput.value = 'master@2025';
  } else if (role === 'Staff Faculty') {
    userIdInput.value = 'NITFAC001';
    passwordInput.value = 'faculty@2025';
  } else {
    userIdInput.value = 'NITADMIN';
    passwordInput.value = 'admin@2025';
  }
};

if (roleOptions.length) {
  roleOptions.forEach((option) => {
    option.addEventListener('click', () => {
      roleOptions.forEach((btn) => btn.classList.remove('active'));
      option.classList.add('active');
      const role = option.dataset.role || 'Student';
      if (selectedRoleInput) selectedRoleInput.value = role;
      applyDemoCredentials(role);
    });
  });

  const requestedRole = new URLSearchParams(window.location.search).get('role');
  const requestedRoleOption = Array.from(roleOptions).find(
    (option) => option.dataset.role === requestedRole,
  );
  requestedRoleOption?.click();
}

if (authForm) {
  authForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const role = selectedRoleInput?.value || 'Student';
    const userId = userIdInput?.value.trim();
    const password = passwordInput?.value.trim();

    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role, userId, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Invalid credentials.');
        return;
      }

      window.location.href = data.redirect;
    } catch (error) {
      alert('Login request failed. Please try again.');
      logger.error(error);
    }
  });
}

const userNameEl = document.getElementById('userName');
const userNamePrimary = document.getElementById('userNamePrimary');
const logoutButton = document.getElementById('logoutButton');
const profileButton = document.getElementById('profileButton');
const portalButton = document.getElementById('portalButton');

const setUserName = (fullName) => {
  if (userNameEl) userNameEl.textContent = fullName;
  if (userNamePrimary) userNamePrimary.textContent = fullName;
};

const loadCurrentUser = async () => {
  if (!userNameEl && !userNamePrimary) return;

  try {
    const response = await fetch('/api/me');
    const data = await response.json();

    if (response.ok && data.success && data.user?.fullName) {
      setUserName(data.user.fullName);
      return;
    }
  } catch (error) {
    logger.error('Unable to load current user', error);
  }

  if (window.location.pathname !== '/login') {
    window.location.href = '/login';
  }
};

if (profileButton) {
  profileButton.addEventListener('click', () => {
    window.location.href = '/profile';
  });
}

if (portalButton) {
  portalButton.addEventListener('click', () => {
    window.location.href = '/portal';
  });
}

if (logoutButton) {
  logoutButton.addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.href = '/login';
  });
}

if (userNameEl || userNamePrimary) {
  loadCurrentUser();
}

const profileForm = document.getElementById('profileForm');
const profileImage = document.getElementById('profileImage');
const profilePicInput = document.getElementById('profilePicInput');

if (profileForm) {
  const fillProfileForm = (profile) => {
    const fullNameInput = document.getElementById('fullNameInput');
    const emailInput = document.getElementById('emailInput');
    const phoneInput = document.getElementById('phoneInput');
    const addressInput = document.getElementById('addressInput');
    const userIdInputField = document.getElementById('userIdInput');

    if (fullNameInput) fullNameInput.value = profile.fullName || '';
    if (emailInput) emailInput.value = profile.email || '';
    if (phoneInput) phoneInput.value = profile.phone || '';
    if (addressInput) addressInput.value = profile.address || '';
    if (userIdInputField) userIdInputField.value = profile.userId || '';
    if (profileImage && profile.profilePic) {
      profileImage.src = profile.profilePic;
    }
  };

  const loadProfile = async () => {
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      if (response.ok && data.success && data.user) {
        fillProfileForm(data.user);
        setUserName(data.user.fullName || 'Student');
      }
    } catch (error) {
      logger.error('Unable to load profile', error);
    }
  };

  if (profilePicInput) {
    profilePicInput.addEventListener('change', (event) => {
      const file = event.target.files?.[0];
      if (!file || !profileImage) return;

      const reader = new FileReader();
      reader.onload = () => {
        profileImage.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const payload = {
      full_name: document.getElementById('fullNameInput')?.value.trim(),
      email: document.getElementById('emailInput')?.value.trim(),
      phone: document.getElementById('phoneInput')?.value.trim(),
      address: document.getElementById('addressInput')?.value.trim(),
      profile_pic: profileImage?.src || null,
    };

    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Unable to save profile.');
        return;
      }

      setUserName(data.user.fullName || 'Student');
      alert('Profile updated successfully.');
    } catch (error) {
      logger.error(error);
      alert('Profile update failed.');
    }
  });

  loadProfile();
}

const adminForm = document.getElementById('memberForm');
const memberFormDropdown = document.getElementById('memberFormDropdown');
const studentList = document.getElementById('studentList');
const staffList = document.getElementById('staffList');

const renderMemberCards = (members, container) => {
  if (!container) return;

  if (!members.length) {
    container.innerHTML =
      '<div class="member-card"><small>No members found.</small></div>';
    return;
  }

  container.innerHTML = members
    .map(
      (member) => `
        <div class="member-card">
          <div>
            <strong>${member.fullName}</strong>
            <small>${member.role} • ${member.userId}</small>
          </div>
          <div class="member-actions">
            <button type="button" data-edit-id="${member.id}">Edit</button>
            <button type="button" class="delete-btn" data-delete-id="${member.id}">Delete</button>
          </div>
        </div>
      `,
    )
    .join('');
};

const loadMembers = async () => {
  if (!studentList || !staffList) return;

  try {
    const response = await fetch('/api/admin/members');
    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || 'Unable to load members.');
    }

    renderMemberCards(data.students || [], studentList);
    renderMemberCards(data.staff || [], staffList);

    document.querySelectorAll('[data-edit-id]').forEach((button) => {
      button.addEventListener('click', async () => {
        const memberId = Number(button.dataset.editId);
        const allMembers = [...(data.students || []), ...(data.staff || [])];
        const member = allMembers.find((item) => item.id === memberId);
        if (!member) return;

        if (adminForm) {
          if (memberFormDropdown) memberFormDropdown.open = true;
          adminForm.dataset.mode = 'edit';
          adminForm.dataset.memberId = String(member.id);
          document.getElementById('formModeLabel').textContent = 'Edit Member';
          document.getElementById('memberRole').value = member.role;
          document.getElementById('memberUserId').value = member.userId || '';
          document.getElementById('memberPassword').value = '';
          document.getElementById('memberFullName').value =
            member.fullName || '';
          document.getElementById('memberEmail').value = member.email || '';
          document.getElementById('memberPhone').value = member.phone || '';
          document.getElementById('memberAddress').value = member.address || '';
        }
      });
    });

    document.querySelectorAll('[data-delete-id]').forEach((button) => {
      button.addEventListener('click', async () => {
        const memberId = Number(button.dataset.deleteId);
        const response = await fetch(`/api/admin/members/${memberId}`, {
          method: 'DELETE',
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
          alert(data.message || 'Delete failed.');
          return;
        }
        await loadMembers();
      });
    });
  } catch (error) {
    logger.error(error);
  }
};

if (adminForm) {
  const setCreateMode = () => {
    adminForm.dataset.mode = 'create';
    adminForm.dataset.memberId = '';
    document
      .getElementById('formModeLabel')
      ?.replaceChildren(document.createTextNode('Add Member'));
    adminForm.reset();
    document.getElementById('memberRole')?.focus();
  };

  const cancelButton = document.getElementById('cancelMemberButton');
  if (cancelButton) {
    cancelButton.addEventListener('click', setCreateMode);
  }

  adminForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const payload = {
      role: document.getElementById('memberRole')?.value,
      user_id: document.getElementById('memberUserId')?.value.trim(),
      password: document.getElementById('memberPassword')?.value,
      full_name: document.getElementById('memberFullName')?.value.trim(),
      email: document.getElementById('memberEmail')?.value.trim(),
      phone: document.getElementById('memberPhone')?.value.trim(),
      address: document.getElementById('memberAddress')?.value.trim(),
    };

    const memberId = adminForm.dataset.memberId;
    const method = memberId ? 'PUT' : 'POST';
    const url = memberId
      ? `/api/admin/members/${memberId}`
      : '/api/admin/members';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || 'Member save failed.');
        return;
      }

      setCreateMode();
      await loadMembers();
    } catch (error) {
      logger.error(error);
      alert('Unable to save member.');
    }
  });

  setCreateMode();
  loadMembers();
}
