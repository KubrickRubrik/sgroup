(function () {
  const vscode = acquireVsCodeApi();
  const boot = document.getElementById('boot');
  const auth = document.getElementById('auth');
  const keyInput = document.getElementById('key');
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.getElementById('password-toggle');
  const nicknameInput = document.getElementById('nickname');
  const discordInput = document.getElementById('discord');
  const codeInput = document.getElementById('code');
  const tabLogin = document.getElementById('tab-login');
  const tabCreate = document.getElementById('tab-create');
  const loginLabel = document.getElementById('login-label');
  const authSealButton = document.getElementById('auth-seal');
  const loginButton = document.getElementById('login');
  const loginSpin = document.getElementById('login-spin');
  const authError = document.getElementById('auth-error');
  const SHORT_PASSWORD = 'Пароль не короче 3 символов';
  let authMode = 'login';
  const status = document.getElementById('status');
  const statusSpin = document.getElementById('status-spin');
  const statusText = document.getElementById('status-text');
  const listView = document.getElementById('list-view');
  const banner = document.getElementById('banner');
  const list = document.getElementById('list');
  const chips = document.getElementById('chips');
  const mediaShade = document.getElementById('bf-media-shade');
  const mediaImage = document.getElementById('bf-media-image');
  const mediaVideo = document.getElementById('bf-media-video');
  const mediaFail = document.getElementById('bf-media-fail');
  const mediaPrev = document.getElementById('bf-media-prev');
  const mediaNext = document.getElementById('bf-media-next');
  const bar = document.getElementById('bar');
  const thumb = document.getElementById('thumb');
  const chrome = document.getElementById('chrome');
  const fixesView = document.getElementById('fixes');
  const fixesStatus = document.getElementById('fixes-status');
  const fixesWrap = document.getElementById('fixes-wrap');
  const fixesList = document.getElementById('fixes-list');
  const fixesChips = document.getElementById('fixes-chips');
  const fixesBar = document.getElementById('fixes-bar');
  const fixesThumb = document.getElementById('fixes-thumb');
  const pageRefresh = document.getElementById('page-refresh');
  const pageBags = document.getElementById('page-bags');
  const pageFixes = document.getElementById('page-fixes');
  const pageSync = document.getElementById('page-sync');
  const filterAndroid = document.getElementById('filter-android');
  const filterIos = document.getElementById('filter-ios');
  const filterErrors = document.getElementById('filter-errors');
  const filterIdeas = document.getElementById('filter-ideas');
  const filterMessages = document.getElementById('filter-messages');
  const filterWithoutTask = document.getElementById('filter-without-task');
  const filterWithoutFix = document.getElementById('filter-without-fix');
  const filterApply = document.getElementById('filter-apply');
  const sortOrder = document.getElementById('sort-order');
  const searchOpen = document.getElementById('search-open');
  const searchBox = document.getElementById('search-box');
  const searchInput = document.getElementById('search-input');
  const searchChips = document.getElementById('search-chips');
  const searchError = document.getElementById('search-error');
  const searchIdea = document.getElementById('search-idea');
  const searchClose = document.getElementById('search-close');
  const fontGrow = document.getElementById('font-grow');
  const fontShrink = document.getElementById('font-shrink');
  const profileDrop = document.getElementById('profile-drop');
  const profileButton = document.getElementById('toolbar-profile');
  const profileMenu = document.getElementById('profile-menu');
  const profileList = document.getElementById('profile-list');
  const profileBar = document.getElementById('profile-bar');
  const profileThumb = document.getElementById('profile-thumb');
  const projectDrop = document.getElementById('project-drop');
  const projectButton = document.getElementById('toolbar-project');
  const projectMenu = document.getElementById('project-menu');
  const projectList = document.getElementById('project-list');
  const projectBar = document.getElementById('project-bar');
  const projectThumb = document.getElementById('project-thumb');
  const projectCreate = document.getElementById('project-create');
  const collapseButton = document.getElementById('toolbar-collapse');
  const explorerButton = document.getElementById('toolbar-explorer');
  const sealButton = document.getElementById('toolbar-seal');
  const settingsButton = document.getElementById('toolbar-settings');
  const notices = document.getElementById('bf-notices');
  const talkForm = document.getElementById('bf-talk');
  const talkSwitches = document.getElementById('bf-talk-switches');
  const talkTargets = document.getElementById('bf-talk-targets');
  const talkFix = document.getElementById('bf-talk-fix');
  const talkAndroid = document.getElementById('bf-talk-android');
  const talkIos = document.getElementById('bf-talk-ios');
  const talkRelease = document.getElementById('bf-talk-release');
  const talkReleaseName = document.getElementById('bf-talk-release-name');
  const talkThanks = document.getElementById('bf-talk-thanks');
  const talkDialog = document.getElementById('bf-talk-dialog');
  const talkPublish = document.getElementById('bf-talk-publish');
  const talkDialogField = document.getElementById('bf-talk-dialog-field');
  const talkDialogInput = document.getElementById('bf-talk-dialog-input');
  const talkDialogBar = document.getElementById('bf-talk-dialog-bar');
  const talkDialogThumb = document.getElementById('bf-talk-dialog-thumb');
  const talkInput = document.getElementById('bf-talk-input');
  const talkBar = document.getElementById('bf-talk-bar');
  const talkThumb = document.getElementById('bf-talk-thumb');
  const talkSend = document.getElementById('bf-talk-send');
  const talkThanksRow = document.getElementById('bf-talk-thanks-row');
  const talkThanksIcon = document.getElementById('bf-talk-thanks-icon');
  const talkThanksChips = document.getElementById('bf-talk-thanks-chips');
  const fixEditForm = document.getElementById('bf-fix-edit');
  const fixClose = document.getElementById('bf-fix-close');
  const fixDialogToggle = document.getElementById('bf-fix-dialog');
  const fixAndroid = document.getElementById('bf-fix-android');
  const fixIos = document.getElementById('bf-fix-ios');
  const fixDialogField = document.getElementById('bf-fix-dialog-field');
  const fixDialogInput = document.getElementById('bf-fix-dialog-input');
  const fixDialogBar = document.getElementById('bf-fix-dialog-bar');
  const fixDialogThumb = document.getElementById('bf-fix-dialog-thumb');
  const fixInput = document.getElementById('bf-fix-input');
  const fixBar = document.getElementById('bf-fix-bar');
  const fixThumb = document.getElementById('bf-fix-thumb');
  const fixSend = document.getElementById('bf-fix-send');
  const textMenu = document.getElementById('bf-text-menu');
  const textToneMenu = document.getElementById('bf-text-tone-menu');
  const textFields = {
    talk: {
      input: talkInput,
      button: document.querySelector('.bf-text-spark[data-field="talk"]'),
      reply: true,
    },
    'talk-dialog': {
      input: talkDialogInput,
      button: document.querySelector('.bf-text-spark[data-field="talk-dialog"]'),
    },
    fix: {
      input: fixInput,
      button: document.querySelector('.bf-text-spark[data-field="fix"]'),
      reply: true,
    },
    'fix-dialog': {
      input: fixDialogInput,
      button: document.querySelector('.bf-text-spark[data-field="fix-dialog"]'),
    },
  };
  const textBusy = new Set();
  const textRunId = { talk: 0, 'talk-dialog': 0, fix: 0, 'fix-dialog': 0 };
  const textVariant = { talk: 0, fix: 0 };
  const fixMenu = document.getElementById('bf-fix-menu');
  const fixMenuEdit = document.getElementById('bf-fix-menu-edit');
  const taskMenu = document.getElementById('bf-task-menu');
  const taskMenuCreate = document.getElementById('bf-task-menu-create');
  const taskMenuDuplicate = document.getElementById('bf-task-menu-duplicate');
  const taskMenuLink = document.getElementById('bf-task-menu-link');
  const taskMenuAttach = document.getElementById('bf-task-menu-attach');
  const taskMenuEdit = document.getElementById('bf-task-menu-edit');
  const taskMenuDelete = document.getElementById('bf-task-menu-delete');
  const taskPanel = document.getElementById('bf-task-panel');
  const taskInput = document.getElementById('bf-task-input');
  const taskSave = document.getElementById('bf-task-save');
  const attachPanel = document.getElementById('bf-attach-panel');
  const attachInput = document.getElementById('bf-attach-input');
  const attachSave = document.getElementById('bf-attach-save');
  const taskConfirm = document.getElementById('bf-task-confirm');
  const taskConfirmYes = document.getElementById('bf-task-confirm-yes');
  const taskConfirmNo = document.getElementById('bf-task-confirm-no');
  const jiraAuth = document.getElementById('bf-jira-auth');
  const jiraAuthCard = document.getElementById('bf-jira-auth-card');
  const jiraEmail = document.getElementById('bf-jira-email');
  const jiraToken = document.getElementById('bf-jira-token');
  const jiraSite = document.getElementById('bf-jira-site');
  const jiraAuthSave = document.getElementById('bf-jira-auth-save');
  const jiraAuthCancel = document.getElementById('bf-jira-auth-cancel');
  const jiraCreate = document.getElementById('bf-jira-create');
  const jiraCreateCard = document.getElementById('bf-jira-create-card');
  const jiraCreateBar = document.getElementById('bf-jira-create-bar');
  const jiraCreateThumb = document.getElementById('bf-jira-create-thumb');
  const jiraClose = document.getElementById('bf-jira-close');
  const jiraCreateTitle = document.getElementById('bf-jira-create-title');
  const jiraEpicLink = document.getElementById('bf-jira-epic');
  const jiraEpicEmpty = document.getElementById('bf-jira-epic-empty');
  const jiraPicked = document.getElementById('bf-jira-picked');
  const jiraPickedKey = document.getElementById('bf-jira-picked-key');
  const jiraPickedName = document.getElementById('bf-jira-picked-name');
  const jiraHint = document.getElementById('bf-jira-hint');
  const jiraSearch = document.getElementById('bf-jira-search');
  const jiraHits = document.getElementById('bf-jira-hits');
  const jiraHitsBar = document.getElementById('bf-jira-hits-bar');
  const jiraHitsThumb = document.getElementById('bf-jira-hits-thumb');
  const jiraTitle = document.getElementById('bf-jira-title');
  const jiraForm = document.getElementById('bf-jira-form');
  const jiraFormBar = document.getElementById('bf-jira-form-bar');
  const jiraFormThumb = document.getElementById('bf-jira-form-thumb');
  const jiraBody = document.getElementById('bf-jira-body');
  const jiraBodyLabel = document.getElementById('bf-jira-body-label');
  const jiraBodyBar = document.getElementById('bf-jira-body-bar');
  const jiraBodyThumb = document.getElementById('bf-jira-body-thumb');
  const jiraFiles = document.getElementById('bf-jira-files');
  const jiraOffersBlock = document.getElementById('bf-jira-offers');
  const jiraOfferFiles = document.getElementById('bf-jira-offer-files');
  const jiraLoad = document.getElementById('bf-jira-load');
  const jiraSave = document.getElementById('bf-jira-save');
  const jiraTypeBug = document.getElementById('bf-jira-type-bug');
  const jiraTypeIdea = document.getElementById('bf-jira-type-idea');
  const jiraResize = document.getElementById('bf-jira-resize');

  const GLYPH =
    'M20 22H4V20C4 17.2386 6.23858 15 9 15H15C17.7614 15 20 17.2386 20 20V22ZM12 13C8.68629 13 6 10.3137 6 7C6 3.68629 8.68629 1 12 1C15.3137 1 18 3.68629 18 7C18 10.3137 15.3137 13 12 13Z';
  /** Path from extensions/syn3/assets/var-fill.svg — error chip avatar. */
  const VAR_FILL =
    'M21.5 6.5V17.5L12 23L2.5 17.5V6.5L12 1L21.5 6.5ZM12 10C10.8954 10 10 10.8954 10 12C10 13.1046 10.8954 14 12 14C13.1046 14 14 13.1046 14 12C14 10.8954 13.1046 10 12 10Z';
  /** Path from extensions/syn3/assets/bolt.svg — suggestion chip avatar and release flag. */
  const BOLT = 'M13 10H20L11 23V14H4L13 1V10Z';
  /** Path from extensions/syn3/assets/android.svg — bug and suggestion chip, green. */
  const ANDROID =
    'M112.368,40.466c-4.222,0-7.64,3.326-7.64,7.428 v31.797c0,4.102,3.418,7.428,7.64,7.428c4.214,0,7.632-3.326,7.632-7.428V47.894C120,43.793,116.582,40.466,112.368,40.466z M15.64,40.466c-4.222,0-7.64,3.326-7.64,7.428v31.797c0,4.102,3.418,7.428,7.64,7.428c4.214,0,7.632-3.326,7.632-7.428V47.894 C23.272,43.793,19.854,40.466,15.64,40.466z M28.917,40.466h-0.549v54.503c0,4.327,3.611,7.85,8.065,7.85h5.815 c-0.201,0.655-0.309,1.34-0.309,2.062v15.692c0,4.102,3.426,7.428,7.64,7.428c4.214,0,7.64-3.326,7.64-7.428V104.88 c0-0.722-0.116-1.407-0.309-2.062h14.182c-0.193,0.655-0.302,1.34-0.302,2.062v15.692c0,4.102,3.418,7.428,7.632,7.428 c4.222,0,7.648-3.326,7.648-7.428V104.88c0-0.722-0.116-1.407-0.317-2.062h5.823c4.454,0,8.057-3.522,8.057-7.85V40.466H28.917z M81.53,10.716l1.423-2.092l1.423-2.062l3.17-4.636c0.394-0.572,0.232-1.34-0.356-1.716c-0.58-0.384-1.376-0.226-1.755,0.346 l-4.841,7.052L79.141,9.73C74.54,7.992,69.413,7.021,64,7.021c-5.405,0-10.54,0.971-15.141,2.709l-1.446-2.122l-1.431-2.085 l-3.402-4.967c-0.394-0.572-1.183-0.722-1.771-0.346c-0.58,0.376-0.742,1.144-0.356,1.716l3.17,4.636l1.423,2.062l1.431,2.092 c-10.803,4.899-18.11,14.179-18.11,24.798h71.264C99.632,24.895,92.325,15.616,81.53,10.716z M48.728,25.602 c-2.111,0-3.82-1.663-3.82-3.718c0-2.055,1.709-3.71,3.82-3.71s3.82,1.656,3.82,3.71C52.548,23.939,50.839,25.602,48.728,25.602z M79.272,25.602c-2.111,0-3.82-1.663-3.82-3.718c0-2.055,1.709-3.71,3.82-3.71c2.111,0,3.82,1.656,3.82,3.71 C83.092,23.939,81.383,25.602,79.272,25.602z';
  /** Path from extensions/syn3/assets/apple-fill.svg — bug and suggestion chip, white. */
  const APPLE =
    'M11.6734 7.2221C10.7974 7.2221 9.44138 6.2261 8.01338 6.2621C6.12938 6.2861 4.40138 7.35409 3.42938 9.04609C1.47338 12.4421 2.92538 17.4581 4.83338 20.2181C5.76938 21.5621 6.87338 23.0741 8.33738 23.0261C9.74138 22.9661 10.2694 22.1141 11.9734 22.1141C13.6654 22.1141 14.1454 23.0261 15.6334 22.9901C17.1454 22.9661 18.1054 21.6221 19.0294 20.2661C20.0974 18.7061 20.5414 17.1941 20.5654 17.1101C20.5294 17.0981 17.6254 15.9821 17.5894 12.6221C17.5654 9.81409 19.8814 8.4701 19.9894 8.4101C18.6694 6.4781 16.6414 6.2621 15.9334 6.2141C14.0854 6.0701 12.5374 7.2221 11.6734 7.2221ZM14.7934 4.3901C15.5734 3.4541 16.0894 2.1461 15.9454 0.850098C14.8294 0.898098 13.4854 1.5941 12.6814 2.5301C11.9614 3.3581 11.3374 4.6901 11.5054 5.9621C12.7414 6.0581 14.0134 5.3261 14.7934 4.3901Z';
  mountOsFilter(filterAndroid, 'android');
  mountOsFilter(filterIos, 'ios');
  searchGlyph(searchError, VAR_FILL, true);
  searchGlyph(searchIdea, BOLT, false);
  /** Path from extensions/syn3/assets/code-s-slash-fill.svg — task chip avatar. */
  const CODE_SLASH =
    'M24 12L18.3431 17.6569L16.9289 16.2426L21.1716 12L16.9289 7.75736L18.3431 6.34315L24 12ZM2.82843 12L7.07107 16.2426L5.65685 17.6569L0 12L5.65685 6.34315L7.07107 7.75736L2.82843 12ZM9.78845 21H7.66009L14.2116 3H16.3399L9.78845 21Z';
  /** Path from extensions/syn3/assets/flip-horizontal-fill.svg — duplicate mark. */
  const FLIP_HORIZONTAL =
    'M11 2V22H13V2H11ZM7 6V18H4V6H7ZM4 4C2.89543 4 2 4.89543 2 6V18C2 19.1046 2.89543 20 4 20H7C8.10457 20 9 19.1046 9 18V6C9 4.89543 8.10457 4 7 4H4ZM15 6C15 4.89543 15.8954 4 17 4H20C21.1046 4 22 4.89543 22 6V18C22 19.1046 21.1046 20 20 20H17C15.8954 20 15 19.1046 15 18V6Z';
  /** Path from extensions/syn3/assets/link.svg — copy task link. */
  const LINK =
    'M17.6567 14.8285L16.2425 13.4143L17.6567 12.0001C19.2188 10.438 19.2188 7.9053 17.6567 6.3432C16.0946 4.78111 13.5619 4.78111 11.9998 6.3432L10.5856 7.75742L9.17139 6.3432L10.5856 4.92899C12.9287 2.58584 16.7277 2.58584 19.0709 4.92899C21.414 7.27214 21.414 11.0712 19.0709 13.4143L17.6567 14.8285ZM14.8282 17.657L13.414 19.0712C11.0709 21.4143 7.27189 21.4143 4.92875 19.0712C2.5856 16.728 2.5856 12.929 4.92875 10.5859L6.34296 9.17163L7.75717 10.5859L6.34296 12.0001C4.78086 13.5622 4.78086 16.0949 6.34296 17.657C7.90506 19.219 10.4377 19.219 11.9998 17.657L13.414 16.2427L14.8282 17.657ZM14.8282 7.75742L16.2425 9.17163L9.17139 16.2427L7.75717 14.8285L14.8282 7.75742Z';
  /** Path from extensions/syn3/assets/like-fill.svg — thanks flag. */
  const LIKE_FILL =
    'M2 8.99997H5V21H2C1.44772 21 1 20.5523 1 20V9.99997C1 9.44769 1.44772 8.99997 2 8.99997ZM7.29289 7.70708L13.6934 1.30661C13.8693 1.13066 14.1479 1.11087 14.3469 1.26016L15.1995 1.8996C15.6842 2.26312 15.9026 2.88253 15.7531 3.46966L14.5998 7.99997H21C22.1046 7.99997 23 8.8954 23 9.99997V12.1043C23 12.3656 22.9488 12.6243 22.8494 12.8658L19.755 20.3807C19.6007 20.7554 19.2355 21 18.8303 21H8C7.44772 21 7 20.5523 7 20V8.41419C7 8.14897 7.10536 7.89462 7.29289 7.70708Z';
  const ARROW_UP =
    'M12 4.83582L5.79291 11.0429L7.20712 12.4571L12 7.66424L16.7929 12.4571L18.2071 11.0429L12 4.83582ZM12 10.4857L5.79291 16.6928L7.20712 18.107L12 13.3141L16.7929 18.107L18.2071 16.6928L12 10.4857Z';
  const BRANCH = 18;
  const ROW_GAP = 10;
  const STAMP_BLOCK = 12;
  const BODY_GAP = 4;
  const CHANNEL_ITEM = ':scope > .report, :scope > .talk';

  let hasMore = false;
  let loading = false;
  let applying = false;
  let anchored = false;
  let sessionOn = false;
  let page = 'bags';
  const search = {
    bags: { open: false, ran: false, pending: false, query: '', errors: true, ideas: true },
    fixes: { open: false, ran: false, pending: false, query: '' },
  };
  let bagsPageSize = 10;
  let fixesPageSize = 10;
  let bagsShowThread = false;
  let pageLoadPanel = null;
  let pageLoadTitle = null;
  let pageLoadRange = null;
  let pageLoadValue = null;
  let pageLoadThread = null;
  let pageLoadThreadInput = null;
  let pageLoadFor = '';
  let bagsBody = 'boot';
  let showErrors = true;
  let showIdeas = true;
  let showMessages = true;
  let showAndroid = true;
  let showIos = true;
  let onlyWithoutTask = false;
  let onlyWithoutFix = false;
  let draftErrors = true;
  let draftIdeas = true;
  let draftMessages = true;
  let draftAndroid = true;
  let draftIos = true;
  let draftWithoutTask = false;
  let draftWithoutFix = false;
  const sortOldest = { bags: false, fixes: false };
  let admins = [];
  let projects = [];
  let canManageProjectIds = new Set();
  let canWriteMessage = false;
  let canWriteFix = false;
  let syncBusy = false;
  let syncWanted = false;
  let syncTicket = 0;
  let syncRows = [];
  let projectEditBusy = false;
  let profileEditBusy = false;
  let rightsEditBusy = false;
  let rightsState = null;
  let activeProfileId = null;
  let activeProjectId = null;
  let pendingProfile = null;
  const opening = new Set();
  const olderReplies = new Set();
  const userClosed = new Set();
  const locks = new Set();
  const loadedThreads = new Set();
  const revealOnArrival = new Set();
  let talkBusy = false;
  let fixEditBusy = false;
  let fixEditId = '';
  let taskBusy = false;
  const duplicateBusy = new Set();
  let taskTicket = 0;
  let taskParentId = '';
  let taskReplyId = '';
  let taskAnchor = null;
  let taskX = 0;
  let taskY = 0;
  let jiraBusy = false;
  let jiraTicket = 0;
  let jiraParentId = '';
  let jiraSaved = [];
  let jiraEpic = null;
  let jiraSearchTicket = 0;
  let jiraSearchTimer = 0;
  let jiraType = 'Bug';
  let jiraMode = 'create';
  let jiraLoading = false;
  let jiraHistory = [];
  let jiraHistoryAt = -1;
  let jiraHistoryLock = false;
  let jiraUndoGuard = false;
  let jiraLineGuard = false;
  let jiraComposeOpen = false;
  let jiraReplyId = '';
  let jiraIssueUrl = '';
  let jiraIssueKey = '';
  let jiraOriginIds = [];
  let jiraDrag = null;
  let jiraMedia = [];
  let jiraRow = [];
  let jiraMediaDrag = '';
  let fixEditSavedDialog = '';
  const releaseById = new Map();
  let pendingFlash = '';
  let flashTimer = 0;
  /** @type {{ id: string, tone: 'error' | 'idea' | 'talk' }[]} */
  let replyTargets = [];
  const LOCK_CLOSED =
    'M13 7h.5c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5h-8c-.83 0-1.5-.67-1.5-1.5v-5C3.5 7.67 4.17 7 5 7H5.5V5.5C5.5 3.57 7.07 2 9 2s3.5 1.57 3.5 3.5V7zm-5.5 0h4V5.5c0-1.1-.9-2-2-2s-2 .9-2 2V7zM5 8.5v5h8v-5H5z';
  const LOCK_OPEN =
    'M5 7h8.5c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5h-8C4.17 15 3.5 14.33 3.5 13.5v-5C3.5 7.67 4.17 7 5 7zm6.5-1.5V7H10V5.5c0-1.1.9-2 2-2s2 .9 2 2V6h1.5V5.5C15.5 3.57 13.93 2 12 2s-3.5 1.57-3.5 3.5zM5 8.5v5h8v-5H5z';
  const NOTICE_MS = 3000;
  const NOTICE_CLOSE =
    'M10.5859 12.0001L2.79297 4.20718L4.20718 2.79297L12.0001 10.5858L19.793 2.79297L21.2072 4.20718L13.4143 12.0001L21.2072 19.7929L19.793 21.2072L12.0001 13.4143L4.20718 21.2072L2.79297 19.7929L10.5859 12.0001Z';
  const NOTICE_EXPAND =
    'M11.9999 13.1714L16.9497 8.22168L18.3639 9.63589L11.9999 15.9999L5.63599 9.63589L7.0502 8.22168L11.9999 13.1714Z';
  const PLAY_LARGE =
    'M6 20.1956V3.80409C6 3.01866 6.86395 2.53981 7.53 2.95609L20.6432 11.1519C21.2699 11.5435 21.2699 12.4562 20.6432 12.8479L7.53 21.0436C6.86395 21.4599 6 20.9811 6 20.1956Z';
  const MEDIA_PREV =
    'M10.8284 12.0007L15.7782 16.9504L14.364 18.3646L8 12.0007L14.364 5.63672L15.7782 7.05093L10.8284 12.0007Z';
  const MEDIA_NEXT =
    'M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z';
  const NOTICE_ERROR =
    'M17.5 2.47363L23 11.9999L17.5 21.5262H6.5L1 11.9999L6.5 2.47363H17.5ZM8.63398 8.16979L13.634 16.83L15.366 15.83L10.366 7.16979L8.63398 8.16979Z';
  const NOTICE_WARNING =
    'M12.8659 3.00017L22.3922 19.5002C22.6684 19.9785 22.5045 20.5901 22.0262 20.8662C21.8742 20.954 21.7017 21.0002 21.5262 21.0002H2.47363C1.92135 21.0002 1.47363 20.5525 1.47363 20.0002C1.47363 19.8246 1.51984 19.6522 1.60761 19.5002L11.1339 3.00017C11.41 2.52187 12.0216 2.358 12.4999 2.63414C12.6519 2.72191 12.7782 2.84815 12.8659 3.00017ZM4.20568 19.0002H19.7941L11.9999 5.50017L4.20568 19.0002ZM10.9999 16.0002H12.9999V18.0002H10.9999V16.0002ZM10.9999 9.00017H12.9999V14.0002H10.9999V9.00017Z';
  const NOTICE_INFO =
    'M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z';
  const CHECK_DOUBLE =
    'M11.602 13.7599L13.014 15.1719L21.4795 6.7063L22.8938 8.12051L13.014 18.0003L6.65 11.6363L8.06421 10.2221L10.189 12.3469L11.602 13.7599ZM11.6037 10.9322L16.5563 5.97949L17.9666 7.38977L13.014 12.3424L11.6037 10.9322ZM8.77698 16.5873L7.36396 18.0003L1 11.6363L2.41421 10.2221L3.82723 11.6352L3.82604 11.6363L8.77698 16.5873Z';
  const CHAT_ICON =
    'M5.76282 17H20V5H4V18.3851L5.76282 17ZM6.45455 19L2 22.5V4C2 3.44772 2.44772 3 3 3H21C21.5523 3 22 3.44772 22 4V18C22 18.5523 21.5523 19 21 19H6.45455Z';
  const SEND_ICON =
    'M1.94607 9.31531C1.42353 9.14113 1.4194 8.8601 1.95682 8.68096L21.043 2.31889C21.5715 2.14273 21.8746 2.43854 21.7265 2.95682L16.2733 22.0431C16.1223 22.5715 15.8177 22.5899 15.5944 22.0875L11.9999 13.9999L17.9999 5.99993L9.99992 11.9999L1.94607 9.31531Z';
  const LOADER_ICON =
    'M12 2C12.5523 2 13 2.44772 13 3V6C13 6.55228 12.5523 7 12 7C11.4477 7 11 6.55228 11 6V3C11 2.44772 11.4477 2 12 2ZM12 17C12.5523 17 13 17.4477 13 18V21C13 21.5523 12.5523 22 12 22C11.4477 22 11 21.5523 11 21V18C11 17.4477 11.4477 17 12 17ZM22 12C22 12.5523 21.5523 13 21 13H18C17.4477 13 17 12.5523 17 12C17 11.4477 17.4477 11 18 11H21C21.5523 11 22 11.4477 22 12ZM7 12C7 12.5523 6.55228 13 6 13H3C2.44772 13 2 12.5523 2 12C2 11.4477 2.44772 11 3 11H6C6.55228 11 7 11.4477 7 12ZM19.0711 19.0711C18.6805 19.4616 18.0474 19.4616 17.6569 19.0711L15.5355 16.9497C15.145 16.5592 15.145 15.9261 15.5355 15.5355C15.9261 15.145 16.5592 15.145 16.9497 15.5355L19.0711 17.6569C19.4616 18.0474 19.4616 18.6805 19.0711 19.0711ZM8.46447 8.46447C8.07394 8.85499 7.44078 8.85499 7.05025 8.46447L4.92893 6.34315C4.53841 5.95262 4.53841 5.31946 4.92893 4.92893C5.31946 4.53841 5.95262 4.53841 6.34315 4.92893L8.46447 7.05025C8.85499 7.44078 8.85499 8.07394 8.46447 8.46447ZM4.92893 19.0711C4.53841 18.6805 4.53841 18.0474 4.92893 17.6569L7.05025 15.5355C7.44078 15.145 8.07394 15.145 8.46447 15.5355C8.85499 15.9261 8.85499 16.5592 8.46447 16.9497L6.34315 19.0711C5.95262 19.4616 5.31946 19.4616 4.92893 19.0711ZM15.5355 8.46447C15.145 8.07394 15.145 7.44078 15.5355 7.05025L17.6569 4.92893C18.0474 4.53841 18.6805 4.53841 19.0711 4.92893C19.4616 5.31946 19.4616 5.95262 19.0711 6.34315L16.9497 8.46447C16.5592 8.85499 15.9261 8.85499 15.5355 8.46447Z';
  /** Path from assets/sparkling-2-fill.svg — spark beside a text field. */
  const SPARKLE_FILL_ICON =
    'M17.0007 1.20825L18.3195 3.68108L20.7923 4.99992L18.3195 6.31876L17.0007 8.79159L15.6818 6.31876L13.209 4.99992L15.6818 3.68108L17.0007 1.20825ZM8.00065 4.33325L10.6673 9.33325L15.6673 11.9999L10.6673 14.6666L8.00065 19.6666L5.33398 14.6666L0.333984 11.9999L5.33398 9.33325L8.00065 4.33325ZM19.6673 16.3333L18.0007 13.2083L16.334 16.3333L13.209 17.9999L16.334 19.6666L18.0007 22.7916L19.6673 19.6666L22.7923 17.9999L19.6673 16.3333Z';
  const KIND = {
    error: { one: 'ошибку', item: 'ошибка' },
    idea: { one: 'предложение', item: 'предложение' },
    talk: { one: 'сообщение', item: 'сообщение' },
  };
  const KIND_ORDER = ['error', 'idea', 'talk'];

  function noticeButton(className, label, pathD) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.title = label;
    button.setAttribute('aria-label', label);
    const icon = svg('0 0 24 24', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    button.append(icon);
    return button;
  }

  function noticeIcon(pathD) {
    const icon = document.createElement('span');
    icon.className = 'bf-notice-icon';
    icon.setAttribute('aria-hidden', 'true');
    const image = svg('0 0 24 24', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD);
    path.setAttribute('fill', 'currentColor');
    image.append(path);
    icon.append(image);
    return icon;
  }

  function showNotice(text, tone) {
    const body = String(text || '').trim();
    if (!body || !notices) {
      return;
    }
    const kind = tone === 'info' ? 'info' : tone === 'warning' ? 'warning' : 'error';
    const notice = document.createElement('div');
    notice.className = 'bf-notice is-' + kind;
    notice.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    const row = document.createElement('div');
    row.className = 'bf-notice-row';
    const icon = noticeIcon(
      kind === 'info' ? NOTICE_INFO : kind === 'warning' ? NOTICE_WARNING : NOTICE_ERROR,
    );
    const textEl = document.createElement('div');
    textEl.className = 'bf-notice-text';
    textEl.textContent = body;
    const actions = document.createElement('div');
    actions.className = 'bf-notice-actions';
    const close = noticeButton('bf-notice-close', 'Закрыть', NOTICE_CLOSE);
    actions.append(close);
    row.append(icon, textEl, actions);
    notice.append(row);
    const sticky = kind === 'error';
    if (sticky) {
      notice.classList.add('is-open');
    }
    notices.prepend(notice);
    let timer = 0;
    function dismiss() {
      if (timer) {
        window.clearTimeout(timer);
      }
      notice.remove();
    }
    if (!sticky) {
      timer = window.setTimeout(dismiss, NOTICE_MS);
    }
    close.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    });
    requestAnimationFrame(() => {
      if (!notice.isConnected || sticky) {
        return;
      }
      const clamped = textEl.clientHeight;
      textEl.classList.add('is-measuring');
      const full = textEl.scrollHeight;
      textEl.classList.remove('is-measuring');
      if (full <= clamped + 1) {
        return;
      }
      const expand = noticeButton('bf-notice-expand', 'Развернуть', NOTICE_EXPAND);
      expand.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (notice.classList.contains('is-open')) {
          return;
        }
        notice.classList.add('is-open');
        if (timer) {
          window.clearTimeout(timer);
        }
      });
      actions.insertBefore(expand, close);
    });
  }

  function hideStage() {
    boot.hidden = true;
    auth.hidden = true;
    status.hidden = true;
    listView.hidden = true;
    fixesView.hidden = true;
  }

  function filtersDirty() {
    return (
      draftErrors !== showErrors ||
      draftIdeas !== showIdeas ||
      draftMessages !== showMessages ||
      draftAndroid !== showAndroid ||
      draftIos !== showIos ||
      draftWithoutTask !== onlyWithoutTask ||
      draftWithoutFix !== onlyWithoutFix
    );
  }

  function paintFilter(button, on, noun) {
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.classList.toggle('is-off', !on);
    button.title = (on ? 'Скрыть ' : 'Показать ') + noun;
  }

  function paintAbsence(button, on, offTitle) {
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.title = on ? 'Показать все' : offTitle;
  }

  function paintToneFilters() {
    paintFilter(filterAndroid, draftAndroid, 'Android');
    paintFilter(filterIos, draftIos, 'iOS');
    paintFilter(filterErrors, draftErrors, 'ошибки');
    paintFilter(filterIdeas, draftIdeas, 'предложения');
    paintFilter(filterMessages, draftMessages, 'сообщения');
    paintAbsence(filterWithoutTask, draftWithoutTask, 'Показать только без задач');
    paintAbsence(filterWithoutFix, draftWithoutFix, 'Показать только без релиз-ответов');
    filterApply.hidden = !filtersDirty();
  }

  function commitFilters() {
    if (!filtersDirty()) {
      paintToneFilters();
      return;
    }
    showErrors = draftErrors;
    showIdeas = draftIdeas;
    showMessages = draftMessages;
    showAndroid = draftAndroid;
    showIos = draftIos;
    onlyWithoutTask = draftWithoutTask;
    onlyWithoutFix = draftWithoutFix;
    paintToneFilters();
    applyReleaseFilter();
    vscode.postMessage({
      type: 'applyFilters',
      showErrors: showErrors,
      showIdeas: showIdeas,
      showMessages: showMessages,
      showAndroid: showAndroid,
      showIos: showIos,
      onlyWithoutTask: onlyWithoutTask,
      onlyWithoutFix: onlyWithoutFix,
    });
  }

  // Untagged bugs and suggestions stay only while both OS filters are on.
  function platformVisible(platform) {
    if (platform === 'android') {
      return showAndroid;
    }
    if (platform === 'ios') {
      return showIos;
    }
    return showAndroid && showIos;
  }

  function reportHidden(tone, platform) {
    if (tone === 'idea' ? !showIdeas : !showErrors) {
      return true;
    }
    return !platformVisible(platform);
  }

  function sortNow() {
    return page === 'fixes' ? sortOldest.fixes : sortOldest.bags;
  }

  function paintSort() {
    const oldest = sortNow();
    sortOrder.setAttribute('aria-pressed', oldest ? 'true' : 'false');
    sortOrder.title = oldest ? 'Сначала свежие' : 'Сначала старые';
    sortOrder.setAttribute('aria-label', sortOrder.title);
  }

  function searchNow() {
    return page === 'fixes' ? search.fixes : search.bags;
  }

  function paintSearchChrome() {
    const state = searchNow();
    const open = sessionOn && state.open;
    if (searchBox) {
      searchBox.hidden = !open;
    }
    if (searchOpen) {
      searchOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (searchChips) {
      searchChips.hidden = page === 'fixes';
    }
    if (searchInput && document.activeElement !== searchInput) {
      searchInput.value = state.query;
    }
    if (searchError) {
      searchError.setAttribute('aria-pressed', search.bags.errors ? 'true' : 'false');
    }
    if (searchIdea) {
      searchIdea.setAttribute('aria-pressed', search.bags.ideas ? 'true' : 'false');
    }
    if (!open) {
      return;
    }
    filterAndroid.hidden = true;
    filterIos.hidden = true;
    filterErrors.hidden = true;
    filterIdeas.hidden = true;
    filterMessages.hidden = true;
    filterWithoutTask.hidden = true;
    filterWithoutFix.hidden = true;
    filterApply.hidden = true;
  }

  function searchGlyph(target, d, evenodd) {
    if (!target) {
      return;
    }
    const icon = svg('0 0 24 24', '10', '10');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    path.setAttribute('fill', 'currentColor');
    if (evenodd) {
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('clip-rule', 'evenodd');
    }
    icon.append(path);
    target.replaceChildren(icon);
  }

  function revealSearchHits(box) {
    if (!box) {
      return;
    }
    box.querySelectorAll(':scope > .report, :scope > .node, :scope > .talk').forEach((node) => {
      if (!node.classList.contains('is-skel')) {
        node.hidden = false;
      }
    });
  }

  function showBagsSearchEmpty() {
    bagsBody = 'list';
    hasMore = false;
    banner.hidden = true;
    chips.replaceChildren();
    const note = document.createElement('p');
    note.className = 'bf-search-empty';
    note.textContent = 'Результаты не обнаружены';
    chips.append(note);
    hideStage();
    paintChrome();
    updateBar();
  }

  function showSearchSkeleton(which) {
    if (which === 'fixes') {
      showFixNotice('');
      if (!fixesChips) {
        return;
      }
      fixesChips.replaceChildren();
      const fragment = document.createDocumentFragment();
      [
        ['a', 0],
        ['b', 90],
        ['c', 180],
      ].forEach(([variant, delay]) => fragment.append(skeletonReport(variant, delay)));
      fixesChips.append(fragment);
      updateFixesBar();
      return;
    }
    hasMore = false;
    showSkeletonList();
  }

  function runSearch() {
    const which = page === 'fixes' ? 'fixes' : 'bags';
    const state = search[which];
    if (!state.open || !searchInput) {
      return;
    }
    state.query = searchInput.value;
    const query = state.query.trim();
    if (!query) {
      return;
    }
    if (which === 'bags' && !state.errors && !state.ideas) {
      return;
    }
    state.pending = true;
    hasMore = false;
    showSearchSkeleton(which);
    vscode.postMessage({
      type: 'searchChannel',
      page: which,
      query: query,
      errors: which === 'bags' ? state.errors : true,
      ideas: which === 'bags' ? state.ideas : true,
    });
  }

  function closeSearchUi() {
    const which = page === 'fixes' ? 'fixes' : 'bags';
    const state = search[which];
    const ran = state.ran || state.pending;
    state.open = false;
    state.ran = false;
    state.pending = false;
    state.query = '';
    if (which === 'bags') {
      state.errors = true;
      state.ideas = true;
    }
    if (searchInput) {
      searchInput.value = '';
    }
    paintSearchChrome();
    if (!ran) {
      return;
    }
    vscode.postMessage({ type: 'searchClose', page: which, ran: true });
  }

  function toggleSearchChip(which) {
    if (which === 'error') {
      if (search.bags.errors && !search.bags.ideas) {
        return;
      }
      search.bags.errors = !search.bags.errors;
    } else {
      if (search.bags.ideas && !search.bags.errors) {
        return;
      }
      search.bags.ideas = !search.bags.ideas;
    }
    paintSearchChrome();
  }

  function resetSearchUi() {
    search.bags.open = false;
    search.bags.ran = false;
    search.bags.pending = false;
    search.bags.query = '';
    search.bags.errors = true;
    search.bags.ideas = true;
    search.fixes.open = false;
    search.fixes.ran = false;
    search.fixes.pending = false;
    search.fixes.query = '';
    if (searchInput) {
      searchInput.value = '';
    }
    paintChrome();
  }

  function onSearchResult(message) {
    const which = message.page === 'fixes' ? 'fixes' : 'bags';
    const state = search[which];
    const live = message.live === true;
    state.pending = false;
    state.ran = !live;
    if (message.ok === false && typeof message.notice === 'string' && message.notice) {
      showNotice(message.notice, 'error');
    }
    const incoming = Array.isArray(message.chips) ? message.chips : [];
    if (!live && message.empty === true) {
      if (which === 'fixes') {
        if (fixesChips) {
          fixesChips.replaceChildren();
        }
        showFixNotice('Результаты не обнаружены');
      } else {
        showBagsSearchEmpty();
      }
      return;
    }
    if (live && incoming.length === 0) {
      if (which === 'fixes') {
        showFixNotice('Нет данных для загрузки');
      } else {
        showStatus('Нет данных для загрузки', false);
      }
      return;
    }
    const payload = {
      chips: incoming,
      mode: 'replace',
      hasMore: live && message.hasMore === true,
      search: !live,
    };
    if (which === 'fixes') {
      showFixChips(payload);
      return;
    }
    showChips(payload);
  }

  function applyToneFilter() {
    if (search.bags.ran) {
      chips.querySelectorAll(':scope > .report, :scope > .node, :scope > .talk').forEach((node) => {
        if (!node.classList.contains('is-skel')) {
          node.hidden = false;
        }
      });
      syncDayMarks(chips);
      updateBar();
      return;
    }
    chips.querySelectorAll(':scope > .report').forEach((article) => {
      if (article.classList.contains('is-skel')) {
        article.hidden = false;
        return;
      }
      const tone = article.classList.contains('is-idea') ? 'idea' : 'error';
      article.hidden = reportHidden(tone, article.dataset.platform || '');
    });
    chips.querySelectorAll('.talk').forEach((row) => {
      if (row.closest('.fix-thread')) {
        return;
      }
      row.hidden = !showMessages && !row.classList.contains('is-fix') && !row.classList.contains('is-task');
    });
    chips.querySelectorAll('.replies').forEach((box) => layoutElbows(box));
    syncDayMarks(chips);
    updateBar();
  }

  // Release stays visible when category contains any enabled tone.
  // error+idea is shown with only Ошибки on, because error is in the list.
  function releaseShown(node) {
    const tones = String(node.dataset.tones || '')
      .split(',')
      .filter((tone) => tone === 'error' || tone === 'idea');
    if (tones.includes('error') && showErrors) {
      return true;
    }
    if (tones.includes('idea') && showIdeas) {
      return true;
    }
    return tones.length === 0;
  }

  function applyReleaseFilter() {
    if (!fixesChips) {
      return;
    }
    if (search.fixes.ran) {
      fixesChips.querySelectorAll(':scope > .talk.is-release').forEach((row) => {
        row.hidden = false;
      });
      syncDayMarks(fixesChips);
      updateFixesBar();
      return;
    }
    fixesChips.querySelectorAll(':scope > .talk.is-release').forEach((row) => {
      row.hidden = !releaseShown(row);
    });
    syncDayMarks(fixesChips);
    updateFixesBar();
  }

  function channelItem(chip) {
    if (chip.release) {
      return releaseElement(chip);
    }
    if (chip.tone === 'talk') {
      const row = replyElement(
        {
          id: chip.id,
          name: chip.name,
          avatar: chip.avatar,
          text: chip.text,
          timestamp: chip.timestamp,
          profileId: chip.profileId,
          profileName: chip.profileName,
          profileAlias: chip.profileAlias,
        },
        true,
      );
      if (canOpen(chip)) {
        bindTalkThread(row, chip.id);
      }
      return row;
    }
    return reportElement(chip);
  }

  function paintChrome() {
    chrome.hidden = !sessionOn;
    pageBags.setAttribute('aria-pressed', page === 'bags' ? 'true' : 'false');
    pageFixes.setAttribute('aria-pressed', page === 'fixes' ? 'true' : 'false');
    paintToneFilters();
    paintSort();
    if (!sessionOn) {
      paintSearchChrome();
      syncTalkForm();
      return;
    }
    const onFixes = page === 'fixes';
    filterMessages.hidden = onFixes;
    filterWithoutTask.hidden = onFixes;
    filterWithoutFix.hidden = onFixes;
    paintSearchChrome();
    fixesView.hidden = !onFixes;
    if (onFixes) {
      status.hidden = true;
      listView.hidden = true;
      syncTalkForm();
      updateFixesBar();
      return;
    }
    status.hidden = bagsBody !== 'status';
    listView.hidden = bagsBody === 'status';
    syncTalkForm();
  }

  function syncTalkForm() {
    if (!talkForm) {
      return;
    }
    talkForm.hidden = !sessionOn || page !== 'bags' || listView.hidden;
  }

  function setAuthMode(mode) {
    authMode = mode === 'create' ? 'create' : 'login';
    const create = authMode === 'create';
    document.querySelectorAll('.auth-create').forEach((node) => {
      node.hidden = !create;
    });
    tabLogin.setAttribute('aria-selected', create ? 'false' : 'true');
    tabCreate.setAttribute('aria-selected', create ? 'true' : 'false');
    loginLabel.textContent = create ? 'Создать' : 'Войти';
    authError.hidden = true;
    authError.textContent = '';
  }

  function showAuth(error, busy, key) {
    closeSyncPanels();
    sessionOn = false;
    hideStage();
    if (fixesChips) {
      fixesChips.replaceChildren();
    }
    showFixNotice('');
    paintChrome();
    auth.hidden = false;
    loginButton.disabled = busy;
    keyInput.disabled = busy;
    passwordInput.disabled = busy;
    passwordToggle.disabled = busy;
    nicknameInput.disabled = busy;
    discordInput.disabled = busy;
    codeInput.disabled = busy;
    tabLogin.disabled = busy;
    tabCreate.disabled = busy;
    loginSpin.hidden = !busy;
    authError.hidden = !error;
    authError.textContent = error || '';
    if (key === '') {
      keyInput.value = '';
      passwordInput.value = '';
      nicknameInput.value = '';
      discordInput.value = '';
      codeInput.value = '';
      keyInput.focus();
    } else if (typeof key === 'string' && key && !keyInput.value) {
      keyInput.value = key;
      passwordInput.focus();
    }
  }

  function showStatus(text, spin) {
    if (spin && !text) {
      status.classList.remove('is-nodata');
      showSkeletonList();
      return;
    }
    bagsBody = 'status';
    statusSpin.hidden = !spin;
    statusText.hidden = !text;
    statusText.textContent = text || '';
    status.classList.toggle('is-nodata', text === 'Нет данных для загрузки');
    hideStage();
    paintChrome();
    if (!sessionOn) {
      status.hidden = false;
    }
  }

  function skeletonBar(className, delay) {
    const bar = document.createElement('span');
    bar.className = 'skel-bar ' + className;
    bar.style.animationDelay = delay + 'ms';
    return bar;
  }

  function skeletonReport(variant, delay) {
    const article = document.createElement('article');
    article.className = 'report is-skel is-' + variant;
    article.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div');
    body.className = 'body';
    const pill = document.createElement('div');
    pill.className = 'pill';
    pill.append(skeletonBar('avatar', delay), skeletonBar('skel-label', delay + 40));
    const follow = document.createElement('div');
    follow.className = 'follow';
    follow.append(
      skeletonBar('skel-line is-full', delay + 70),
      skeletonBar('skel-line is-mid', delay + 140),
    );
    body.append(pill, follow);
    article.append(elbowNode(), body);
    return article;
  }

  function clearSkeletons() {
    chips.querySelectorAll(':scope > .report.is-skel').forEach((node) => node.remove());
  }

  function placeSkeletons() {
    clearSkeletons();
    const fragment = document.createDocumentFragment();
    [
      ['a', 0],
      ['b', 90],
      ['c', 180],
    ].forEach(([variant, delay]) => fragment.append(skeletonReport(variant, delay)));
    const anchor = chips.querySelector(CHANNEL_ITEM);
    if (anchor) {
      chips.insertBefore(fragment, anchor);
    } else {
      chips.append(fragment);
    }
    layoutElbows(chips);
    updateBar();
  }

  function showSkeletonList() {
    bagsBody = 'list';
    hideStage();
    paintChrome();
    if (!sessionOn) {
      listView.hidden = false;
    }
    banner.hidden = true;
    const reports = chips.querySelectorAll(':scope > .report');
    const onlySkeleton =
      reports.length === 3 &&
      Array.from(reports).every((node) => node.classList.contains('is-skel')) &&
      chips.querySelector(':scope > .node') === null;
    if (onlySkeleton) {
      return;
    }
    chips.replaceChildren();
    placeSkeletons();
  }

  function svg(viewBox, width, height) {
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    element.setAttribute('viewBox', viewBox);
    element.setAttribute('width', width);
    element.setAttribute('height', height);
    element.setAttribute('aria-hidden', 'true');
    return element;
  }

  function plateGlyph(paths, evenodd) {
    const element = svg('0 0 22 22', '22', '22');
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    group.setAttribute('transform', 'translate(4 4) scale(0.58333)');
    for (const d of paths) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      path.setAttribute('fill', '#fff');
      if (evenodd) {
        path.setAttribute('fill-rule', 'evenodd');
        path.setAttribute('clip-rule', 'evenodd');
      }
      group.append(path);
    }
    element.append(group);
    return element;
  }

  function personGlyph() {
    return plateGlyph([GLYPH], false);
  }

  function toneGlyph(tone) {
    if (tone === 'idea') {
      return plateGlyph([BOLT], false);
    }
    return plateGlyph([VAR_FILL], true);
  }

  function caretIcon() {
    const element = svg('0 0 28 26', '14', '13');
    const rim = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    rim.setAttribute(
      'd',
      'M 10.00 3.80 L 18.00 3.80 Q 24.40 3.80 21.42 9.47 L 16.98 17.93 Q 14.00 23.60 11.02 17.93 L 6.58 9.47 Q 3.60 3.80 10.00 3.80 Z',
    );
    rim.setAttribute('fill', '#fff');
    const fill = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    fill.setAttribute(
      'd',
      'M 11.12 5.65 L 16.88 5.65 Q 21.49 5.65 19.35 9.73 L 16.14 15.82 Q 14.00 19.90 11.86 15.82 L 8.65 9.73 Q 6.51 5.65 11.12 5.65 Z',
    );
    fill.setAttribute('fill', 'currentColor');
    element.append(rim, fill);
    return element;
  }

  function avatarNode(url, tone) {
    const plate = document.createElement('span');
    plate.className = 'avatar';
    if (tone === 'error' || tone === 'idea') {
      plate.classList.add(tone === 'idea' ? 'is-idea' : 'is-error');
    }
    if (url) {
      const image = document.createElement('img');
      image.alt = '';
      image.src = url;
      plate.append(image);
      return plate;
    }
    plate.append(tone === 'error' || tone === 'idea' ? toneGlyph(tone) : personGlyph());
    return plate;
  }

  function appendReleaseOs(head, release) {
    const code = release && (release.platform === 1 || release.platform === 2 || release.platform === 3) ? release.platform : 3;
    const marks = document.createElement('span');
    marks.className = 'release-os';
    if (code === 1 || code === 3) {
      marks.append(platformMark('android'));
    }
    if (code === 2 || code === 3) {
      marks.append(platformMark('ios'));
    }
    head.append(marks);
  }

  function syncOsToggles(android, ios, allowed) {
    [android, ios].forEach((box) => {
      if (!box) {
        return;
      }
      box.disabled = !allowed;
      if (!allowed) {
        box.checked = true;
      }
    });
  }

  function keepOneOs(android, ios, changed) {
    if (!android || !ios || !changed) {
      return;
    }
    if (!android.checked && !ios.checked) {
      changed.checked = true;
    }
  }

  function osCode(android, ios) {
    const androidOn = !!(android && android.checked && !android.disabled);
    const iosOn = !!(ios && ios.checked && !ios.disabled);
    if (androidOn && iosOn) {
      return 3;
    }
    if (androidOn) {
      return 1;
    }
    if (iosOn) {
      return 2;
    }
    return 0;
  }

  function mountOsFilter(button, kind) {
    if (!button) {
      return;
    }
    const element = svg(kind === 'android' ? '0 0 128 128' : '0 0 24 24', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', kind === 'android' ? ANDROID : APPLE);
    path.setAttribute('fill', 'currentColor');
    if (kind === 'android') {
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('clip-rule', 'evenodd');
    }
    element.append(path);
    button.append(element);
  }

  function platformMark(kind) {
    const mark = document.createElement('span');
    mark.className = 'pill-os is-' + kind;
    mark.title = kind === 'android' ? 'Android' : 'iOS';
    const element = svg(kind === 'android' ? '0 0 128 128' : '0 0 24 24', '16', '16');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', kind === 'android' ? ANDROID : APPLE);
    path.setAttribute('fill', 'currentColor');
    if (kind === 'android') {
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('clip-rule', 'evenodd');
    }
    element.append(path);
    mark.append(element);
    return mark;
  }

  function appendPillText(pill, chip) {
    const platform = chip.platform === 'android' || chip.platform === 'ios' ? chip.platform : '';
    if (platform) {
      pill.append(platformMark(platform));
    }
    const recordId = String(chip.recordId || '').trim();
    if (recordId) {
      const badge = document.createElement('span');
      badge.className = 'pill-id';
      badge.setAttribute('role', 'button');
      badge.textContent = 'ID';
      badge.title = recordId;
      pill.append(badge);
    }
    const screen = String(chip.screen || '').trim();
    if (screen) {
      const badge = document.createElement('span');
      badge.className = 'pill-screen';
      badge.textContent = screen;
      badge.title = screen;
      pill.append(badge);
    }
    const profileName = String(chip.profileName || '').trim();
    const profileId = String(chip.profileId || '').trim();
    if (profileName && profileId) {
      const badge = document.createElement('span');
      badge.className = 'pill-profile';
      badge.setAttribute('role', 'button');
      badge.textContent = profileName;
      badge.title = profileName;
      pill.append(badge);
    }
    const mail = String(chip.mail || '').trim();
    if (mail) {
      const extra = document.createElement('span');
      extra.className = 'pill-label pill-mail';
      extra.textContent = mail;
      extra.title = mail;
      pill.append(extra);
    }
  }

  function canOpen(chip) {
    return typeof chip.threadId === 'string' && chip.threadId.length > 0 && chip.replyCount > 0;
  }

  function elbowNode() {
    const elbow = document.createElement('div');
    elbow.className = 'elbow';
    elbow.setAttribute('aria-hidden', 'true');
    const stem = document.createElement('span');
    stem.className = 'elbow-stem';
    stem.hidden = true;
    const element = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    element.setAttribute('width', String(BRANCH));
    element.setAttribute('height', '100%');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.4');
    path.setAttribute('stroke-linecap', 'butt');
    element.append(path);
    elbow.append(stem, element);
    return elbow;
  }

  function toneColor(node) {
    if (!node) {
      return '#6e6e6e';
    }
    if (node.classList.contains('is-skel')) {
      return '#6e6e6e';
    }
    if (node.classList.contains('is-idea')) {
      return '#37beb0';
    }
    if (node.classList.contains('is-fix')) {
      return '#6ebea0';
    }
    if (node.classList.contains('is-task')) {
      return '#7eb0ea';
    }
    if (node.classList.contains('report') || node.classList.contains('is-error')) {
      return '#f2554a';
    }
    if (node.closest('.replies')) {
      return '#6e6e6e';
    }
    const report = node.closest('.report');
    if (report) {
      return report.classList.contains('is-idea') ? '#37beb0' : '#f2554a';
    }
    return '#6e6e6e';
  }

  let elbowMix = 0;

  function elbowColors(node) {
    if (!node) {
      return ['#6e6e6e'];
    }
    if (node.classList.contains('is-release')) {
      const tones = String(node.dataset.tones || '')
        .split(',')
        .filter((tone) => tone === 'error' || tone === 'idea');
      if (tones.includes('idea')) {
        return ['#37beb0'];
      }
      if (tones.includes('error')) {
        return ['#f2554a'];
      }
    }
    return [toneColor(node)];
  }

  function elbowPaint(colors) {
    if (colors.length > 1) {
      return 'linear-gradient(to bottom, ' + colors.join(', ') + ')';
    }
    return colors[0] || '#6e6e6e';
  }

  function paintElbow(elbow, colors) {
    const svg = elbow.querySelector('svg');
    const path = elbow.querySelector('path');
    if (!svg || !path || colors.length === 0) {
      return;
    }
    let gradient = svg.querySelector('linearGradient');
    if (colors.length < 2) {
      if (gradient) {
        gradient.remove();
      }
      path.setAttribute('stroke', 'currentColor');
      elbow.style.color = colors[0];
      return;
    }
    if (!gradient) {
      elbowMix += 1;
      gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      gradient.setAttribute('id', 'bf-elbow-' + elbowMix);
      gradient.setAttribute('gradientUnits', 'objectBoundingBox');
      gradient.setAttribute('x1', '0');
      gradient.setAttribute('y1', '0');
      gradient.setAttribute('x2', '0');
      gradient.setAttribute('y2', '1');
      svg.insertBefore(gradient, path);
    }
    gradient.replaceChildren();
    colors.forEach((color, index) => {
      const stop = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stop.setAttribute('offset', String(index / (colors.length - 1)));
      stop.setAttribute('stop-color', color);
      gradient.append(stop);
    });
    path.setAttribute('stroke', 'url(#' + gradient.getAttribute('id') + ')');
    elbow.style.color = colors[0];
  }

  function layoutElbows(parent) {
    const nodes = Array.from(parent.children).filter(
      (node) =>
        !node.hidden &&
        (node.classList.contains('report') ||
          node.classList.contains('node') ||
          node.classList.contains('talk')),
    );
    nodes.forEach((node, index) => {
      const gapped = index > 0;
      node.classList.toggle('has-gap', gapped);
      const hasStamp = !!node.querySelector(':scope > .body > .stamp');
      const half = node.classList.contains('is-day')
        ? 11
        :         node.classList.contains('report') ||
            node.classList.contains('is-fix') ||
            node.classList.contains('is-task') ||
            node.classList.contains('is-release')
          ? 18
          : 11;
      const mid = (gapped ? ROW_GAP : 0) + (hasStamp ? STAMP_BLOCK + BODY_GAP : 0) + half;
      const radius = Math.min(8, Math.max(2, mid - 1));
      const turnY = mid - radius;
      const elbow = node.querySelector(':scope > .elbow');
      if (!elbow) {
        return;
      }
      const path = elbow.querySelector('path');
      if (path) {
        path.setAttribute(
          'd',
          'M1 0 V' +
            turnY +
            ' Q1 ' +
            mid +
            ' ' +
            (1 + radius) +
            ' ' +
            mid +
            ' H' +
            BRANCH,
        );
      }
      const next = nodes[index + 1];
      const ownColors = elbowOwnColors(node, next);
      paintElbow(elbow, ownColors);
      const stem = elbow.querySelector('.elbow-stem');
      if (!stem) {
        return;
      }
      if (next) {
        stem.hidden = false;
        stem.style.top = turnY + 'px';
        stem.style.background = elbowPaint(elbowColors(next));
      } else {
        stem.hidden = true;
      }
    });
    if (parent.classList.contains('replies')) {
      const follow = parent.parentElement;
      if (follow && follow.classList.contains('follow')) {
        const first = nodes[0];
        if (first) {
          follow.style.setProperty('--reply-thread', elbowPaint(elbowOwnColors(first, nodes[1])));
        } else {
          follow.style.removeProperty('--reply-thread');
        }
      }
    }
  }

  function elbowOwnColors(node, next) {
    if (!node) {
      return ['#6e6e6e'];
    }
    if (node.classList.contains('node')) {
      return elbowColors(next || node);
    }
    return elbowColors(node);
  }

  function arrowIcon() {
    const icon = svg('0 0 24 24', '16', '16');
    icon.setAttribute('class', 'load-ico');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', ARROW_UP);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    return icon;
  }

  function requestOlder() {
    if (loading || !hasMore) {
      return;
    }
    loading = true;
    ensureChannelLoad();
    placeSkeletons();
    vscode.postMessage({ type: 'loadOlder' });
  }

  function loadNode(onClick) {
    const node = document.createElement('div');
    node.className = 'node is-load';
    node.append(elbowNode());
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'load-chip';
    button.setAttribute('aria-label', 'Подгрузить ещё');
    button.append(arrowIcon());
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled) {
        return;
      }
      onClick(button);
    });
    node.append(button);
    return node;
  }

  function ensureChannelLoad() {
    const existing = chips.querySelector(':scope > .node.is-load');
    if (!hasMore || loading) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    if (!existing) {
      chips.prepend(loadNode(() => requestOlder()));
    }
  }

  function quoteNode(text, media) {
    const wrap = document.createElement('div');
    wrap.className = 'quote-wrap';
    const row = mediaRow(Array.isArray(media) ? media : []);
    if (row) {
      wrap.append(row);
    }
    if (text) {
      wrap.append(clampButton('quote', text));
    }
    return wrap;
  }

  function chipMediaList(chip) {
    if (!chip || !Array.isArray(chip.media)) {
      return [];
    }
    return chip.media.filter((item) => {
      if (!item || item.host !== 'discord') {
        return false;
      }
      if (item.kind !== 'image' && item.kind !== 'video') {
        return false;
      }
      return typeof item.url === 'string' && /^https:\/\/\S+$/.test(item.url);
    });
  }

  function mediaRow(items) {
    if (!items.length) {
      return null;
    }
    const row = document.createElement('div');
    row.className = 'bf-media-row';
    items.forEach((item, index) => {
      row.append(mediaSquare(item, items, index));
    });
    return row;
  }

  function mediaSquare(item, items, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bf-media-square';
    const video = item.kind === 'video';
    button.setAttribute('aria-label', video ? 'Открыть видео' : 'Открыть изображение');
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openMediaShade(items, index);
    });
    const poster = video && /^https:\/\/\S+$/.test(String(item.poster || '')) ? item.poster : '';
    if (video && !poster) {
      button.append(mediaGlyph(PLAY_LARGE, '16'));
      return button;
    }
    const image = document.createElement('img');
    image.alt = '';
    image.src = poster || item.url;
    if (video) {
      image.addEventListener('error', () => {
        image.replaceWith(mediaGlyph(PLAY_LARGE, '16'));
      });
    }
    button.append(image);
    return button;
  }

  function mediaGlyph(pathD, size) {
    const icon = svg('0 0 24 24', size, size);
    icon.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    return icon;
  }

  let mediaItems = [];
  let mediaIndex = 0;

  function openMediaShade(items, index) {
    if (!mediaShade || !items.length) {
      return;
    }
    mediaItems = items;
    mediaIndex = index;
    mediaShade.hidden = false;
    showMediaItem();
  }

  function closeMediaShade() {
    if (!mediaShade || mediaShade.hidden) {
      return;
    }
    mediaShade.hidden = true;
    clearMediaFrame();
    mediaItems = [];
    mediaIndex = 0;
  }

  function stepMedia(step) {
    if (mediaItems.length < 2) {
      return;
    }
    const count = mediaItems.length;
    mediaIndex = (mediaIndex + step + count) % count;
    showMediaItem();
  }

  function clearMediaFrame() {
    if (mediaImage) {
      mediaImage.onerror = null;
      mediaImage.hidden = true;
      mediaImage.removeAttribute('src');
    }
    if (mediaVideo) {
      mediaVideo.onerror = null;
      mediaVideo.hidden = true;
      mediaVideo.pause();
      mediaVideo.removeAttribute('src');
    }
    if (mediaFail) {
      mediaFail.hidden = true;
    }
  }

  function showMediaItem() {
    const item = mediaItems[mediaIndex];
    if (!item) {
      return;
    }
    clearMediaFrame();
    const several = mediaItems.length > 1;
    if (mediaPrev) {
      mediaPrev.hidden = !several;
    }
    if (mediaNext) {
      mediaNext.hidden = !several;
    }
    const remote = typeof item.url === 'string' && /^https:\/\//.test(item.url);
    const preview =
      typeof item.poster === 'string' &&
      (/^https:\/\//.test(item.poster) || /^data:image\/[a-z0-9.+-]+;base64,/i.test(item.poster))
        ? item.poster
        : '';
    const playable = item.kind === 'video' && remote;
    const src = playable || remote ? item.url : preview;
    const node = playable ? mediaVideo : mediaImage;
    if (!node || !src) {
      if (mediaFail) {
        mediaFail.hidden = false;
      }
      return;
    }
    node.hidden = false;
    node.onerror = () => {
      node.onerror = null;
      node.hidden = true;
      if (item.kind === 'video' && mediaVideo) {
        mediaVideo.pause();
      }
      if (mediaFail) {
        mediaFail.hidden = false;
      }
    };
    node.src = src;
  }

  function paintMediaArrows() {
    if (mediaPrev && !mediaPrev.firstChild) {
      mediaPrev.append(mediaGlyph(MEDIA_PREV, '16'));
    }
    if (mediaNext && !mediaNext.firstChild) {
      mediaNext.append(mediaGlyph(MEDIA_NEXT, '16'));
    }
  }

  paintMediaArrows();
  if (mediaShade) {
    mediaShade.addEventListener('click', (event) => {
      if (event.target === mediaShade) {
        closeMediaShade();
      }
    });
  }
  if (mediaPrev) {
    mediaPrev.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      stepMedia(-1);
    });
  }
  if (mediaNext) {
    mediaNext.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      stepMedia(1);
    });
  }

  function clampButton(className, text) {
    const node = document.createElement('div');
    node.className = className;
    node.textContent = text;
    node.addEventListener('click', (event) => {
      const selection = window.getSelection();
      if (
        selection &&
        !selection.isCollapsed &&
        selection.anchorNode &&
        node.contains(selection.anchorNode)
      ) {
        return;
      }
      event.stopPropagation();
      node.classList.toggle('is-open');
      updateBar();
      updateFixesBar();
    });
    return node;
  }

  function releaseBubble(kind, text) {
    const bubble = document.createElement('div');
    bubble.className = kind === 'dialog' ? 'release-dialog' : 'release-reply';
    bubble.append(clampButton('release-bubble-text', text));
    return bubble;
  }

  function releaseElement(chip) {
    const release = chip.release;
    const row = document.createElement('div');
    row.className = 'talk is-channel is-release';
    row.dataset.id = chip.id;
    row.dataset.tone = 'talk';
    const day = dayKey(chip.timestamp);
    if (day) {
      row.dataset.day = day;
    }
    const main = document.createElement('div');
    main.className = 'talk-main';
    const head = document.createElement('div');
    head.className = 'talk-head release-head';
    const categories = Array.isArray(release.categories) ? release.categories : [];
    const tones = [];
    if (categories.includes('error')) {
      tones.push('error');
      row.classList.add('is-error');
    }
    if (categories.includes('idea')) {
      tones.push('idea');
      row.classList.add('is-idea');
    }
    if (tones.length > 0) {
      row.dataset.tones = tones.join(',');
    }
    row.hidden = !releaseShown(row);
    KIND_ORDER.filter((tone) => categories.includes(tone)).forEach((tone) => {
      head.append(avatarNode('', tone));
    });
    appendReleaseOs(head, release);
    const label = document.createElement('span');
    label.className = 'release-title';
    label.textContent = release.n >= 1 ? `Релизный фикс №${release.n}` : 'Релизный фикс';
    head.append(label);
    if (release.webhook && chip.avatar) {
      head.append(avatarNode(chip.avatar, 'talk'));
    }
    const shownName = release.webhook && chip.name ? chip.name : release.ownerName;
    if (shownName) {
      const name = document.createElement('span');
      name.className = 'talk-name';
      name.textContent = shownName;
      head.append(name);
    }
    const line = document.createElement('div');
    line.className = 'release-line';
    line.append(head);
    if (canWriteFix && release.fixId >= 1 && (release.release === true || release.release === false)) {
      line.append(releaseFlagButton(chip, release, 'release'));
    }
    if (canWriteFix && release.fixId >= 1 && (release.thanks === true || release.thanks === false)) {
      line.append(releaseFlagButton(chip, release, 'thanks'));
    }
    if (canWriteFix && release.fixId >= 1 && (release.enabled === true || release.enabled === false)) {
      line.append(releasePublishButton(chip, release));
    }
    main.append(line);
    const dialog = typeof release.dialog === 'string' ? release.dialog.trim() : '';
    if (dialog) {
      main.append(releaseBubble('dialog', dialog));
      if (chip.text) {
        main.append(releaseBubble('reply', chip.text));
      }
    } else if (chip.text) {
      main.append(clampButton('quote', chip.text));
    }
    const reports = Array.isArray(release.reports) ? release.reports : [];
    if (reports.length > 0) {
      main.append(releaseReports(reports));
    }
    const body = document.createElement('div');
    body.className = 'body';
    const stampText = formatStamp(chip.timestamp);
    if (stampText) {
      const stamp = document.createElement('div');
      stamp.className = 'stamp';
      stamp.textContent = stampText;
      body.append(stamp);
    }
    body.append(main);
    row.append(elbowNode(), body);
    if (canOpen(chip)) {
      bindTalkThread(row, chip.id);
    }
    releaseById.set(chip.id, chip);
    row.addEventListener('contextmenu', (event) => {
      if (!canWriteFix) {
        return;
      }
      const current = releaseById.get(chip.id);
      const fixId = current && current.release ? current.release.fixId : 0;
      if (!(fixId >= 1)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      openFixMenu(event.clientX, event.clientY, chip.id);
    });
    return row;
  }

  function releaseFlagButton(chip, release, field) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'release-flag ' + (field === 'release' ? 'is-bolt' : 'is-like') + (release[field] === true ? ' is-on' : '');
    button.dataset.field = field;
    paintFlag(button, false);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.classList.contains('is-busy')) {
        return;
      }
      const next = !button.classList.contains('is-on');
      paintFlag(button, true);
      vscode.postMessage({
        type: 'setFlag',
        id: chip.id,
        fixId: release.fixId,
        field: field,
        value: next,
        webhook: release.webhook === true,
      });
    });
    return button;
  }

  function paintFlag(button, busy) {
    button.classList.toggle('is-busy', busy);
    button.disabled = busy;
    button.setAttribute('aria-busy', busy ? 'true' : 'false');
    const on = button.classList.contains('is-on');
    const field = button.dataset.field;
    const label = field === 'release' ? (busy ? 'Релиз' : on ? 'В обновлении' : 'В работе') : 'Благодарность';
    button.setAttribute('aria-label', label);
    button.title = label;
    if (busy) {
      const spin = document.createElement('span');
      spin.className = 'spinner';
      button.replaceChildren(spin);
      return;
    }
    const icon = svg('0 0 24 24', '16', '16');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', field === 'release' ? BOLT : LIKE_FILL);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    button.replaceChildren(icon);
  }

  function releasePublishButton(chip, release) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'release-publish' + (release.enabled === true ? ' is-on' : '');
    paintPublish(button, false);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.classList.contains('is-busy')) {
        return;
      }
      const next = !button.classList.contains('is-on');
      paintPublish(button, true);
      vscode.postMessage({
        type: 'setEnabled',
        id: chip.id,
        fixId: release.fixId,
        enabled: next,
        webhook: release.webhook === true,
      });
    });
    return button;
  }

  function paintPublish(button, busy) {
    button.classList.toggle('is-busy', busy);
    button.disabled = busy;
    button.setAttribute('aria-busy', busy ? 'true' : 'false');
    const on = button.classList.contains('is-on');
    const label = busy ? 'Публикация' : on ? 'Снять публикацию' : 'Опубликовать';
    button.setAttribute('aria-label', label);
    button.title = label;
    if (busy) {
      const spin = document.createElement('span');
      spin.className = 'spinner';
      button.replaceChildren(spin);
      return;
    }
    const icon = svg('0 0 24 24', '16', '16');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', CHECK_DOUBLE);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    button.replaceChildren(icon);
  }

  function releaseReports(reports) {
    const row = document.createElement('div');
    row.className = 'release-reports';
    reports.forEach((report) => {
      const reportId = String(report.reportId || '').trim();
      if (!reportId) {
        return;
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'release-report';
      const id = document.createElement('span');
      id.className = 'release-report-id';
      id.textContent = 'ID-' + reportId.slice(-4);
      id.title = reportId;
      button.append(id);
      const nickname = String(report.nickname || '').trim();
      if (nickname) {
        const nick = document.createElement('span');
        nick.className = 'release-report-nick';
        nick.textContent = nickname;
        nick.title = nickname;
        button.append(nick);
      }
      button.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        vscode.postMessage({ type: 'clipboardWrite', text: reportId });
      });
      row.append(button);
    });
    return row;
  }

  function duplicateMark() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'duplicate-mark';
    button.setAttribute('aria-label', 'Это дублирующая задача');
    const icon = svg('0 0 24 24', '18', '18');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', FLIP_HORIZONTAL);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    button.append(icon);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      showNotice('Это дублирующая задача', 'info');
    });
    return button;
  }

  function paintDuplicateMark(article, on) {
    const row = article.querySelector(':scope > .body > .chip-row');
    if (!row) {
      return;
    }
    const existing = row.querySelector(':scope > .duplicate-mark');
    if (!on) {
      if (existing) {
        existing.remove();
      }
      return;
    }
    if (existing) {
      return;
    }
    const pill = row.querySelector(':scope > .pill');
    const mark = duplicateMark();
    if (pill) {
      pill.after(mark);
      return;
    }
    row.prepend(mark);
  }

  function reportElement(chip) {
    const article = document.createElement('article');
    article.className = 'report is-' + (chip.tone === 'idea' ? 'idea' : 'error');
    article.dataset.id = chip.id;
    article.dataset.tone = chip.tone === 'idea' ? 'idea' : 'error';
    article.dataset.platform = chip.platform === 'android' || chip.platform === 'ios' ? chip.platform : '';
    const day = dayKey(chip.timestamp);
    if (day) {
      article.dataset.day = day;
    }
    article.hidden = reportHidden(article.dataset.tone, article.dataset.platform);
    article.dataset.duplicate = chip.duplicate === true ? 'true' : 'false';
    article.dataset.profileId = String(chip.profileId || '').trim();
    article.dataset.profileName = String(chip.profileName || '').trim();
    article.dataset.profileAlias = String(chip.profileAlias || '').trim();
    const pill = document.createElement(canOpen(chip) ? 'button' : 'div');
    pill.className = 'pill';
    if (pill instanceof HTMLButtonElement) {
      pill.type = 'button';
    }
    pill.append(avatarNode('', chip.tone === 'idea' ? 'idea' : 'error'));
    appendPillText(pill, chip);
    const openable = canOpen(chip);
    if (openable) {
      const chevron = document.createElement('span');
      chevron.className = 'chevron is-collapsed';
      chevron.append(caretIcon());
      pill.append(chevron);
    }
    pill.addEventListener('contextmenu', (event) => {
      if (!(canWriteMessage || canWriteFix)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      openTaskMenu(event.clientX, event.clientY, 'pill', chip.id, '', '', pill);
    });
    if (openable || pill.querySelector('.pill-profile, .pill-id')) {
      pill.addEventListener('click', (event) => {
        if (event.target instanceof Element && event.target.closest('.pill-id')) {
          event.preventDefault();
          event.stopPropagation();
          const value = String(chip.recordId || '').trim();
          if (!value) {
            return;
          }
          vscode.postMessage({ type: 'clipboardWrite', text: value });
          return;
        }
        if (event.target instanceof Element && event.target.closest('.pill-profile')) {
          event.preventDefault();
          event.stopPropagation();
          const url = String(chip.profileUrl || '').trim();
          if (!/^https?:\/\//i.test(url)) {
            showNotice('Добавь ссылку на профиль', 'error');
            return;
          }
          vscode.postMessage({ type: 'confirmOpenLinkUrl', url: url });
          return;
        }
        if (openable) {
          toggleThread(article, chip.id);
        }
      });
    }
    const chipRow = document.createElement('div');
    chipRow.className = 'chip-row';
    chipRow.append(pill);
    if (chip.duplicate === true) {
      chipRow.append(duplicateMark());
    }
    if (typeof chip.threadId === 'string' && chip.threadId.length > 0) {
      chipRow.append(lockButton(chip.id));
    }
    chipRow.append(chatButton(chip.id, article.dataset.tone || 'error'));
    const body = document.createElement('div');
    body.className = 'body';
    const stampText = formatStamp(chip.timestamp);
    if (stampText) {
      const stamp = document.createElement('div');
      stamp.className = 'stamp';
      stamp.textContent = stampText;
      body.append(stamp);
    }
    body.append(chipRow);
    const media = chipMediaList(chip);
    if (chip.quote || media.length) {
      const follow = document.createElement('div');
      follow.className = 'follow';
      follow.append(quoteNode(chip.quote, media));
      body.append(follow);
    }
    article.append(elbowNode(), body);
    return article;
  }

  function followOf(article, quote) {
    const body = article.querySelector(':scope > .body');
    let follow = body.querySelector(':scope > .follow');
    if (!follow) {
      follow = document.createElement('div');
      follow.className = 'follow';
      if (quote) {
        follow.append(quoteNode(quote));
      }
      body.append(follow);
    }
    return follow;
  }

  function parkChannelText(main, follow) {
    const text = main.querySelector(':scope > .talk-text');
    if (!text) {
      return;
    }
    let wrap = follow.querySelector(':scope > .quote-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'quote-wrap';
      follow.prepend(wrap);
    }
    if (text.parentElement !== wrap) {
      wrap.append(text);
    }
  }

  function unparkChannelText(article) {
    const main = article.querySelector(':scope > .body > .talk-main');
    if (!main) {
      return;
    }
    const follow = main.querySelector(':scope > .follow');
    const text = follow && follow.querySelector(':scope > .quote-wrap > .talk-text');
    if (!text || !follow) {
      return;
    }
    main.insertBefore(text, follow);
    const wrap = follow.querySelector(':scope > .quote-wrap');
    if (wrap) {
      wrap.remove();
    }
  }

  function closeThread(article) {
    const id = article.dataset.id;
    if (id) {
      opening.delete(id);
    }
    article.classList.remove('is-open');
    unparkChannelText(article);
    const follow = article.querySelector('.follow');
    const quote = follow ? follow.querySelector('.quote') : null;
    const replies = article.querySelector('.replies');
    if (replies) {
      replies.remove();
    }
    if (follow && !quote) {
      follow.remove();
    } else if (follow) {
      follow.classList.remove('is-open', 'has-replies');
    }
    const chevron = article.querySelector('.chevron');
    if (chevron) {
      chevron.classList.add('is-collapsed');
    }
    updateBar();
    syncCollapse();
  }

  function toggleThread(article, id) {
    if (article.classList.contains('is-locked')) {
      return;
    }
    if (article.classList.contains('is-open')) {
      userClosed.add(id);
      revealOnArrival.delete(id);
      closeThread(article);
      return;
    }
    if (opening.has(id)) {
      userClosed.delete(id);
      revealOnArrival.add(id);
      syncCollapse();
      return;
    }
    userClosed.delete(id);
    revealOnArrival.add(id);
    opening.add(id);
    vscode.postMessage({ type: 'openThread', id: id, reveal: true });
  }

  function threadWantsOpen(article) {
    const id = article.dataset.id || '';
    return article.classList.contains('is-open') || revealOnArrival.has(id);
  }

  function threadArticles() {
    return Array.from(chips.querySelectorAll(':scope > .report, :scope > .talk.is-channel')).filter(
      (article) => article.querySelector('.chevron') && !article.classList.contains('is-locked'),
    );
  }

  function openAnswered(root, force) {
    const box = root || chips;
    box.querySelectorAll(':scope > .report, :scope > .talk').forEach((article) => {
      const id = article.dataset.id;
      if (!id || !article.querySelector('.chevron')) {
        return;
      }
      if (
        article.classList.contains('is-locked') ||
        article.classList.contains('is-open') ||
        opening.has(id)
      ) {
        return;
      }
      if (!force && userClosed.has(id)) {
        return;
      }
      userClosed.delete(id);
      toggleThread(article, id);
    });
  }

  function bagsArticle(id) {
    return chips.querySelector(
      ':scope > .report[data-id="' + cssEscape(id) + '"], :scope > .talk[data-id="' + cssEscape(id) + '"]',
    );
  }

  function loadArrivingThreads(ids) {
    ids.forEach((id) => {
      if (typeof id !== 'string' || !id) {
        return;
      }
      const article = bagsArticle(id);
      if (!article || !article.querySelector('.chevron')) {
        return;
      }
      if (article.classList.contains('is-open') || opening.has(id)) {
        return;
      }
      const reveal = bagsShowThread && !article.classList.contains('is-locked') && !userClosed.has(id);
      if (!reveal && loadedThreads.has(id)) {
        return;
      }
      if (reveal) {
        revealOnArrival.add(id);
      }
      opening.add(id);
      vscode.postMessage({ type: 'openThread', id: id, reveal: reveal });
    });
  }

  function replyElement(reply, channel) {
    const row = document.createElement('div');
    row.className = 'talk' + (channel ? ' is-channel' : '');
    row.dataset.id = reply.id;
    if (channel) {
      row.dataset.tone = 'talk';
      row.dataset.profileId = String(reply.profileId || '').trim();
      row.dataset.profileName = String(reply.profileName || '').trim();
      row.dataset.profileAlias = String(reply.profileAlias || '').trim();
      const day = dayKey(reply.timestamp);
      if (day) {
        row.dataset.day = day;
      }
    }
    const main = document.createElement('div');
    main.className = 'talk-main';
    if (isBetaFix(reply.text)) {
      row.classList.add('is-fix');
      const line = document.createElement('div');
      line.className = 'chip-row';
      line.append(fixChip(betaFixUrl(reply.text)));
      if (channel) {
        line.append(chatButton(reply.id, 'talk'));
      }
      main.append(line);
    } else if (isBetaTask(reply.text)) {
      row.classList.add('is-task');
      const line = document.createElement('div');
      line.className = 'chip-row';
      line.append(taskChip(reply));
      if (channel) {
        line.append(chatButton(reply.id, 'talk'));
      }
      main.append(line);
    } else {
      const head = document.createElement('div');
      head.className = 'talk-head';
      head.append(avatarNode(reply.avatar));
      const name = document.createElement('span');
      name.className = 'talk-name';
      name.textContent = reply.name;
      head.append(name);
      if (channel) {
        head.append(chatButton(reply.id, 'talk'));
      }
      main.append(head);
      if (reply.text) {
        main.append(clampButton('talk-text', reply.text));
      }
    }
    if (channel) {
      const body = document.createElement('div');
      body.className = 'body';
      const stampText = formatStamp(reply.timestamp);
      if (stampText) {
        const stamp = document.createElement('div');
        stamp.className = 'stamp';
        stamp.textContent = stampText;
        body.append(stamp);
      }
      body.append(main);
      row.append(elbowNode(), body);
      return row;
    }
    row.append(elbowNode(), main);
    return row;
  }

  function replyShown(reply) {
    if (isBetaDuplicate(reply.text)) {
      return false;
    }
    return showMessages || isBetaFix(reply.text) || isBetaTask(reply.text);
  }

  function isBetaDuplicate(text) {
    return String(text || '')
      .split('\n')
      .some((line) => line.trim() === 'beta_duplicate');
  }

  function isBetaFix(text) {
    return String(text || '')
      .split('\n')
      .some((line) => line.trim() === 'beta_fix');
  }

  function isBetaTask(text) {
    return String(text || '')
      .split('\n')
      .some((line) => line.trim() === 'beta_task');
  }

  function betaTaskUrl(text) {
    const match = String(text || '').match(/\[задачу\]\((https?:\/\/[^)\s]+)\)/i);
    return match ? match[1] : '';
  }

  const TASK_ISSUE_KEY = /^[A-Z][A-Z0-9]+-\d+$/i;

  function taskIssueKey(url) {
    const raw = String(url || '').trim();
    if (!raw) {
      return '';
    }
    try {
      const parts = new URL(raw).pathname.split('/').filter(Boolean);
      const browse = parts.lastIndexOf('browse');
      if (browse >= 0 && parts[browse + 1] && TASK_ISSUE_KEY.test(parts[browse + 1])) {
        return parts[browse + 1].toUpperCase();
      }
      for (let i = parts.length - 1; i >= 0; i -= 1) {
        if (TASK_ISSUE_KEY.test(parts[i])) {
          return parts[i].toUpperCase();
        }
      }
    } catch {
      // not an absolute URL
    }
    const tail = raw.match(/([A-Z][A-Z0-9]+-\d+)(?:\?|#|\/|$)/i);
    return tail ? tail[1].toUpperCase() : '';
  }

  function taskChipLabel(url) {
    const key = taskIssueKey(url);
    return key || 'задача';
  }

  function isTaskUrl(value) {
    const url = String(value || '').trim();
    return /^https?:\/\/\S+$/i.test(url) && !url.includes(')');
  }

  function betaFixUrl(text) {
    const match = String(text || '').match(/\[релизный фикс\]\((https?:\/\/[^)\s]+)\)/i);
    return match ? match[1] : '';
  }

  function checkIcon() {
    const icon = svg('0 0 24 24', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z',
    );
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    return icon;
  }

  function fixChip(url) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'talk-fix';
    button.dataset.url = url;
    const plate = document.createElement('span');
    plate.className = 'talk-fix-plate';
    plate.append(checkIcon());
    const label = document.createElement('span');
    label.className = 'talk-fix-label';
    label.textContent = 'релизный фикс';
    button.append(plate, label);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.target instanceof Element && event.target.closest('.chevron')) {
        return;
      }
      onFixClick(button);
    });
    return button;
  }

  function taskIcon() {
    const icon = svg('0 0 24 24', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', CODE_SLASH);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    return icon;
  }

  function taskChip(reply) {
    const url = betaTaskUrl(reply.text);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'talk-task';
    button.dataset.url = url;
    const plate = document.createElement('span');
    plate.className = 'talk-task-plate';
    plate.append(taskIcon());
    const label = document.createElement('span');
    label.className = 'talk-task-label';
    label.textContent = taskChipLabel(url);
    const face = document.createElement('span');
    face.className = 'talk-task-face';
    face.append(avatarNode(reply.avatar));
    const name = document.createElement('span');
    name.className = 'talk-task-name';
    name.textContent = reply.name || '—';
    face.append(name);
    button.append(plate, label);
    if (url) {
      button.append(taskLinkMark());
    }
    button.append(face);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.target instanceof Element && event.target.closest('.talk-task-link')) {
        if (url) {
          vscode.postMessage({ type: 'clipboardWrite', text: url, kind: 'link' });
        }
        return;
      }
      if (!url) {
        return;
      }
      vscode.postMessage({ type: 'openTaskLink', url: url });
    });
    button.addEventListener('contextmenu', (event) => {
      if (!(canWriteMessage || canWriteFix)) {
        return;
      }
      const report = button.closest('.report');
      const parentId = report ? report.dataset.id || '' : '';
      if (!parentId) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      openTaskMenu(event.clientX, event.clientY, 'task', parentId, reply.id, url, button);
    });
    return button;
  }

  function taskLinkMark() {
    const mark = document.createElement('span');
    mark.className = 'talk-task-link';
    mark.setAttribute('role', 'button');
    mark.title = 'Копировать ссылку';
    mark.setAttribute('aria-label', 'Копировать ссылку');
    const icon = svg('0 0 24 24', '12', '12');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', LINK);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    mark.append(icon);
    return mark;
  }

  function placeFixed(node, x, y) {
    node.hidden = false;
    node.style.left = '0px';
    node.style.top = '0px';
    const rect = node.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
    node.style.left = left + 'px';
    node.style.top = top + 'px';
  }

  function placeNear(node, anchor, x, y) {
    if (anchor && anchor.isConnected) {
      const box = anchor.getBoundingClientRect();
      placeFixed(node, box.left, box.bottom + 6);
      return;
    }
    placeFixed(node, x, y);
  }

  function bumpTask() {
    taskTicket += 1;
    taskBusy = false;
    return taskTicket;
  }

  function closeTaskMenu() {
    if (!taskMenu) {
      return;
    }
    taskMenu.hidden = true;
  }

  function closeTaskPanel() {
    bumpTask();
    taskParentId = '';
    taskReplyId = '';
    if (taskPanel) {
      taskPanel.hidden = true;
    }
    if (taskInput) {
      taskInput.value = '';
    }
    syncTaskSave();
  }

  function closeAttachPanel() {
    bumpTask();
    taskParentId = '';
    taskReplyId = '';
    if (attachPanel) {
      attachPanel.hidden = true;
    }
    if (attachInput) {
      attachInput.value = '';
    }
    syncAttachSave();
  }

  function closeTaskConfirm() {
    bumpTask();
    if (taskConfirm) {
      taskConfirm.hidden = true;
    }
    syncTaskConfirm();
  }

  function syncTaskSave() {
    if (!taskSave || !taskInput) {
      return;
    }
    taskSave.disabled = taskBusy || !isTaskUrl(taskInput.value);
    taskInput.disabled = taskBusy;
  }

  function syncAttachSave() {
    if (!attachSave || !attachInput) {
      return;
    }
    const fixId = attachInput.value.trim();
    const busy = taskBusy && attachPanel && !attachPanel.hidden;
    attachSave.disabled = taskBusy || !/^\d+$/.test(fixId) || Number(fixId) < 1;
    attachInput.disabled = taskBusy;
    paintAttachSave(busy);
  }

  function paintAttachSave(busy) {
    if (!attachSave) {
      return;
    }
    attachSave.classList.toggle('is-busy', busy);
    attachSave.setAttribute('aria-busy', busy ? 'true' : 'false');
    const spin = attachSave.querySelector(':scope > .spinner');
    if (busy) {
      if (!spin) {
        const next = document.createElement('span');
        next.className = 'spinner';
        next.setAttribute('aria-hidden', 'true');
        attachSave.prepend(next);
      }
      return;
    }
    if (spin) {
      spin.remove();
    }
  }

  function syncTaskConfirm() {
    if (taskConfirmYes) {
      taskConfirmYes.disabled = taskBusy;
    }
    if (taskConfirmNo) {
      taskConfirmNo.disabled = taskBusy;
    }
  }

  function pillHasBetaFix(article) {
    if (!(article instanceof Element)) {
      return false;
    }
    return Boolean(article.querySelector('.replies .talk.is-fix'));
  }

  function openTaskMenu(x, y, mode, parentId, replyId, url, anchor) {
    if (!(canWriteMessage || canWriteFix) || taskBusy || !taskMenu) {
      return;
    }
    if (taskPanel) {
      taskPanel.hidden = true;
    }
    if (attachPanel) {
      attachPanel.hidden = true;
    }
    if (taskConfirm) {
      taskConfirm.hidden = true;
    }
    if (taskInput) {
      taskInput.value = '';
    }
    if (attachInput) {
      attachInput.value = '';
    }
    bumpTask();
    taskAnchor = anchor || null;
    taskX = x;
    taskY = y;
    taskParentId = parentId;
    taskReplyId = replyId || '';
    if (taskMenuCreate) {
      taskMenuCreate.hidden = mode !== 'pill';
    }
    if (taskMenuDuplicate) {
      const report = anchor instanceof Element ? anchor.closest('.report') : null;
      const on = report instanceof HTMLElement && report.dataset.duplicate === 'true';
      taskMenuDuplicate.hidden = mode !== 'pill';
      taskMenuDuplicate.textContent = on ? 'Снять дубликат' : 'Отметить как дубликат';
      taskMenuDuplicate.dataset.value = on ? 'false' : 'true';
    }
    if (taskMenuLink) {
      taskMenuLink.hidden = mode !== 'pill';
    }
    if (taskMenuAttach) {
      const report = anchor instanceof Element ? anchor.closest('.report') : null;
      const tone = report instanceof HTMLElement ? report.dataset.tone || '' : '';
      const reportId =
        report instanceof HTMLElement
          ? String(report.querySelector('.pill-id')?.getAttribute('title') || '').trim()
          : '';
      const hasFix = report instanceof HTMLElement ? pillHasBetaFix(report) : false;
      taskMenuAttach.hidden =
        mode !== 'pill' ||
        !canWriteFix ||
        (tone !== 'error' && tone !== 'idea') ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reportId) ||
        hasFix;
    }
    if (taskMenuEdit) {
      taskMenuEdit.hidden = mode !== 'task';
    }
    if (taskMenuDelete) {
      taskMenuDelete.hidden = mode !== 'task';
    }
    taskMenu.dataset.url = url || '';
    placeFixed(taskMenu, x, y);
  }

  function openTaskPanel(anchor) {
    if (!taskPanel || !taskInput) {
      return;
    }
    const parentId = taskParentId;
    const replyId = taskReplyId;
    const url = taskMenu ? taskMenu.dataset.url || '' : '';
    closeTaskMenu();
    if (taskConfirm) {
      taskConfirm.hidden = true;
    }
    if (attachPanel) {
      attachPanel.hidden = true;
    }
    bumpTask();
    taskParentId = parentId;
    taskReplyId = replyId;
    taskInput.value = url;
    placeNear(taskPanel, anchor || taskAnchor, taskX, taskY);
    syncTaskSave();
    taskInput.focus();
  }

  function openAttachPanel(anchor) {
    if (!attachPanel || !attachInput) {
      return;
    }
    const parentId = taskParentId;
    closeTaskMenu();
    if (taskConfirm) {
      taskConfirm.hidden = true;
    }
    if (taskPanel) {
      taskPanel.hidden = true;
    }
    bumpTask();
    taskParentId = parentId;
    attachInput.value = '';
    placeNear(attachPanel, anchor || taskAnchor, taskX, taskY);
    syncAttachSave();
    attachInput.focus();
  }

  function openTaskConfirm() {
    if (!taskConfirm) {
      return;
    }
    const parentId = taskParentId;
    const replyId = taskReplyId;
    closeTaskMenu();
    if (taskPanel) {
      taskPanel.hidden = true;
    }
    if (attachPanel) {
      attachPanel.hidden = true;
    }
    bumpTask();
    taskParentId = parentId;
    taskReplyId = replyId;
    placeNear(taskConfirm, taskAnchor, taskX, taskY);
    syncTaskConfirm();
  }

  function submitTask() {
    if (taskBusy || !taskInput || !isTaskUrl(taskInput.value) || !taskParentId) {
      return;
    }
    taskBusy = true;
    syncTaskSave();
    vscode.postMessage({
      type: 'saveTaskLink',
      parentId: taskParentId,
      replyId: taskReplyId,
      url: taskInput.value.trim(),
      ticket: taskTicket,
    });
  }

  function submitAttach() {
    if (taskBusy || !attachInput || !taskParentId) {
      return;
    }
    const raw = attachInput.value.trim();
    if (!/^\d+$/.test(raw)) {
      return;
    }
    const fixId = Number(raw);
    if (!Number.isSafeInteger(fixId) || fixId < 1) {
      return;
    }
    taskBusy = true;
    syncAttachSave();
    vscode.postMessage({
      type: 'attachFix',
      id: taskParentId,
      fixId: fixId,
      ticket: taskTicket,
    });
  }

  function onAttachFixResult(message) {
    const notice = typeof message.notice === 'string' ? message.notice : '';
    if (notice) {
      showNotice(notice, message.accepted === true ? 'info' : 'error');
    }
    if (message.ticket !== undefined && message.ticket !== taskTicket) {
      return;
    }
    taskBusy = false;
    if (message.accepted === true) {
      taskParentId = '';
      if (attachPanel) {
        attachPanel.hidden = true;
      }
      if (attachInput) {
        attachInput.value = '';
      }
      bumpTask();
    }
    syncAttachSave();
  }

  function submitTaskDelete() {
    if (taskBusy || !taskParentId || !taskReplyId) {
      return;
    }
    taskBusy = true;
    syncTaskConfirm();
    vscode.postMessage({
      type: 'deleteTaskLink',
      parentId: taskParentId,
      replyId: taskReplyId,
      ticket: taskTicket,
    });
  }

  function onTaskResult(message) {
    const notice = typeof message.notice === 'string' ? message.notice : '';
    if (notice) {
      showNotice(notice, 'error');
    }
    if (message.ticket !== taskTicket) {
      return;
    }
    taskBusy = false;
    if (message.accepted === true) {
      taskParentId = '';
      taskReplyId = '';
      if (taskPanel) {
        taskPanel.hidden = true;
      }
      if (taskInput) {
        taskInput.value = '';
      }
      if (taskConfirm) {
        taskConfirm.hidden = true;
      }
      bumpTask();
    }
    syncTaskSave();
    syncTaskConfirm();
  }

  function takeJiraEpics(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw.filter(
      (epic) =>
        epic &&
        typeof epic.name === 'string' &&
        typeof epic.url === 'string' &&
        typeof epic.key === 'string' &&
        epic.name &&
        epic.url &&
        epic.key,
    );
  }

  function closeJiraAuth() {
    jiraBusy = false;
    if (jiraAuth) {
      jiraAuth.hidden = true;
    }
    syncJiraAuth();
  }

  function closeJiraCreate(options) {
    const keepTicket = Boolean(options && options.keepTicket);
    if (!keepTicket) {
      jiraTicket += 1;
      jiraSearchTicket += 1;
      jiraParentId = '';
      jiraReplyId = '';
      jiraIssueUrl = '';
      jiraIssueKey = '';
      jiraOriginIds = [];
      jiraMode = 'create';
    }
    jiraBusy = false;
    jiraLoading = false;
    window.clearTimeout(jiraSearchTimer);
    jiraEpic = null;
    jiraSaved = [];
    if (jiraCreate) {
      jiraCreate.hidden = true;
    }
    if (jiraSearch) {
      jiraSearch.value = '';
    }
    if (jiraTitle) {
      jiraTitle.value = '';
    }
    jiraMedia = [];
    jiraRow = [];
    jiraMediaDrag = '';
    if (jiraBody) {
      jiraBody.replaceChildren();
    }
    paintJiraFiles();
    if (jiraHits) {
      jiraHits.replaceChildren();
    }
    paintJiraEpic();
    if (!keepTicket) {
      setJiraHeading('Задача в эпик');
    }
    syncJiraSave();
  }

  function syncJiraAuth() {
    if (!jiraAuthSave || !jiraEmail || !jiraToken || !jiraSite) {
      return;
    }
    const ready = jiraEmail.value.trim() && jiraToken.value.trim() && jiraSite.value.trim();
    jiraAuthSave.disabled = jiraBusy || !ready;
    jiraEmail.disabled = jiraBusy;
    jiraToken.disabled = jiraBusy;
    jiraSite.disabled = jiraBusy;
    if (jiraAuthCancel) {
      jiraAuthCancel.disabled = jiraBusy;
    }
  }

  function syncJiraSave() {
    if (!jiraSave || !jiraTitle || !jiraBody || !jiraSearch) {
      return;
    }
    const locked = jiraBusy || jiraLoading;
    const ready = jiraEpic && jiraTitle.value.trim() && jiraBodyReady();
    jiraSave.disabled = locked || !ready;
    jiraTitle.disabled = locked;
    jiraBody.contentEditable = locked ? 'false' : 'true';
    jiraBody.setAttribute('aria-disabled', locked ? 'true' : 'false');
    jiraSearch.disabled = locked;
    if (jiraClose) {
      jiraClose.disabled = jiraBusy;
    }
    if (jiraTypeBug) {
      jiraTypeBug.disabled = locked;
    }
    if (jiraTypeIdea) {
      jiraTypeIdea.disabled = locked;
    }
    if (jiraHits) {
      jiraHits.querySelectorAll('button').forEach((button) => {
        button.disabled = locked;
      });
    }
    document.querySelectorAll('.bf-jira-x').forEach((button) => {
      button.disabled = locked;
    });
    document.querySelectorAll('.bf-jira-file').forEach((square) => {
      square.draggable = !locked;
    });
    if (jiraLoad) {
      jiraLoad.hidden = !jiraLoading;
    }
    if (jiraCreateCard) {
      jiraCreateCard.setAttribute('aria-busy', jiraLoading ? 'true' : 'false');
    }
  }

  function paintJiraType() {
    if (jiraTypeBug) {
      jiraTypeBug.setAttribute('aria-pressed', jiraType === 'Bug' ? 'true' : 'false');
    }
    if (jiraTypeIdea) {
      jiraTypeIdea.setAttribute('aria-pressed', jiraType === 'DevTaskFrontend' ? 'true' : 'false');
    }
  }

  function paintJiraEpic() {
    if (!jiraEpicLink || !jiraEpicEmpty || !jiraPicked) {
      return;
    }
    if (!jiraEpic) {
      jiraPicked.hidden = true;
      jiraEpicLink.removeAttribute('href');
      if (jiraPickedKey) {
        jiraPickedKey.textContent = '';
      }
      if (jiraPickedName) {
        jiraPickedName.textContent = '';
      }
      jiraEpicEmpty.hidden = false;
      return;
    }
    jiraEpicEmpty.hidden = true;
    jiraPicked.hidden = false;
    jiraEpicLink.href = jiraEpic.url;
    if (jiraPickedKey) {
      jiraPickedKey.textContent = jiraEpic.key;
    }
    if (jiraPickedName) {
      jiraPickedName.textContent = jiraEpic.name;
    }
  }

  function paintJiraHits(epics, saved) {
    if (!jiraHits) {
      return;
    }
    jiraHits.replaceChildren();
    if (jiraHint) {
      jiraHint.textContent = saved ? 'Сохранённые' : 'Найдено в Jira';
    }
    if (epics.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'bf-jira-empty';
      empty.textContent = saved ? 'Нет сохранённых эпиков' : 'Ничего не найдено';
      jiraHits.append(empty);
    }
    epics.forEach((epic) => {
      const chosen = jiraEpic && jiraEpic.url === epic.url;
      const row = document.createElement('div');
      row.className = 'bf-jira-hit' + (chosen ? ' is-on' : '');
      const pick = document.createElement('button');
      pick.type = 'button';
      pick.className = 'bf-jira-hit-pick';
      pick.setAttribute('aria-pressed', chosen ? 'true' : 'false');
      const name = document.createElement('span');
      name.className = 'bf-jira-hit-name';
      name.textContent = epic.name;
      const key = document.createElement('span');
      key.className = 'bf-jira-hit-key';
      key.textContent = epic.key;
      pick.append(key, name);
      pick.disabled = jiraBusy;
      pick.addEventListener('click', () => selectJiraEpic(epic));
      row.append(pick);
      if (saved) {
        const drop = document.createElement('button');
        drop.type = 'button';
        drop.className = 'bf-jira-hit-drop';
        drop.textContent = 'Убрать';
        drop.disabled = jiraBusy;
        drop.addEventListener('click', () => {
          vscode.postMessage({ type: 'forgetJiraEpic', url: epic.url });
        });
        row.append(drop);
      }
      jiraHits.append(row);
    });
    if (jiraHitsBar && jiraHitsThumb) {
      updateOverlay(jiraHits, jiraHitsBar, jiraHitsThumb);
    }
  }

  function selectJiraEpic(epic) {
    if (jiraBusy) {
      return;
    }
    jiraEpic = epic;
    const known = jiraSaved.some((item) => item.url === epic.url);
    if (!known) {
      jiraSaved = [epic].concat(jiraSaved.filter((item) => item.url !== epic.url));
    }
    if (jiraSearch) {
      jiraSearch.value = '';
    }
    paintJiraEpic();
    paintJiraHits(jiraSaved, true);
    vscode.postMessage({ type: 'rememberJiraEpic', name: epic.name, url: epic.url });
    syncJiraSave();
  }

  function openJiraAuth(message) {
    closeJiraCreate({ keepTicket: true });
    jiraParentId = typeof message.parentId === 'string' ? message.parentId : '';
    if (jiraEmail) {
      jiraEmail.value = typeof message.email === 'string' ? message.email : '';
    }
    if (jiraToken) {
      jiraToken.value = typeof message.token === 'string' ? message.token : '';
    }
    if (jiraSite) {
      jiraSite.value = typeof message.site === 'string' ? message.site : '';
    }
    if (jiraAuth) {
      jiraAuth.hidden = false;
    }
    syncJiraAuth();
    if (jiraEmail) {
      jiraEmail.focus();
    }
  }

  function openJiraCreate(message) {
    closeJiraAuth();
    jiraTicket += 1;
    jiraSearchTicket += 1;
    jiraBusy = false;
    jiraLoading = false;
    jiraMode = 'create';
    jiraReplyId = '';
    jiraIssueUrl = '';
    jiraIssueKey = '';
    jiraOriginIds = [];
    jiraParentId = message.parentId;
    jiraSaved = takeJiraEpics(message.epics);
    jiraEpic = null;
    if (jiraSearch) {
      jiraSearch.value = '';
    }
    if (jiraTitle) {
      jiraTitle.value = '';
    }
    jiraMedia = takeJiraMedia(message.media);
    jiraRow = jiraMedia.slice();
    if (jiraBody) {
      const quote = typeof message.quote === 'string' ? message.quote : '';
      jiraBody.replaceChildren(document.createTextNode(quote));
    }
    paintJiraFiles();
    jiraType = message.tone === 'idea' ? 'DevTaskFrontend' : 'Bug';
    paintJiraType();
    if (jiraCreateCard) {
      jiraCreateCard.style.width = '';
      jiraCreateCard.style.height = '';
    }
    paintJiraEpic();
    paintJiraHits(jiraSaved, true);
    setJiraHeading('Задача в эпик');
    if (jiraCreate) {
      jiraCreate.hidden = false;
      jiraCreate.scrollTop = 0;
    }
    if (jiraForm) {
      jiraForm.scrollTop = 0;
    }
    syncJiraSave();
    syncJiraShade();
    resetJiraHistory();
    if (jiraTitle) {
      jiraTitle.focus();
    }
  }

  function setJiraHeading(text) {
    if (jiraCreateTitle) {
      jiraCreateTitle.textContent = text;
    }
  }

  function looksLikeJiraIssue(url) {
    return (
      /\/browse\/[A-Z][A-Z0-9]+-\d+(?:\/|$|\?|#)/i.test(url) ||
      /[?&]selectedIssue=[A-Z][A-Z0-9]+-\d+/i.test(url)
    );
  }

  function jiraBodyReady() {
    if (jiraBodyText().trim()) {
      return true;
    }
    return jiraMode === 'edit' && Boolean(jiraBody && jiraBody.querySelector('.bf-jira-inline'));
  }

  function jiraFileUrl(id) {
    return 'jira:' + id;
  }

  function jiraMediaSize(value) {
    return typeof value === 'number' && value > 0 && value <= 4000 ? Math.round(value) : 150;
  }

  function takeJiraIssueFiles(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    const items = [];
    const seen = new Set();
    raw.forEach((item) => {
      if (!item || typeof item.attachmentId !== 'string' || !/^\d+$/.test(item.attachmentId) || seen.has(item.attachmentId)) {
        return;
      }
      seen.add(item.attachmentId);
      const mediaId =
        typeof item.mediaId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.mediaId)
          ? item.mediaId
          : '';
      const preview =
        typeof item.preview === 'string' &&
        /^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i.test(item.preview) &&
        item.preview.length < 600000
          ? item.preview
          : '';
      items.push({
        url: jiraFileUrl(item.attachmentId),
        kind: item.video === true ? 'video' : 'image',
        poster: preview,
        host: 'jira',
        name: typeof item.name === 'string' ? item.name : '',
        attachmentId: item.attachmentId,
        mediaId: mediaId,
      });
    });
    return items;
  }

  function takeJiraIssueParts(raw, files) {
    if (!Array.isArray(raw)) {
      return [];
    }
    const parts = [];
    raw.forEach((item) => {
      if (!item) {
        return;
      }
      if (item.kind === 'text' && typeof item.text === 'string') {
        parts.push({ kind: 'text', text: item.text });
        return;
      }
      if (item.kind !== 'media') {
        return;
      }
      const attachmentId = typeof item.attachmentId === 'string' ? item.attachmentId : '';
      const mediaId = typeof item.mediaId === 'string' ? item.mediaId : '';
      let media = files.find(
        (file) => (attachmentId && file.attachmentId === attachmentId) || (mediaId && file.mediaId === mediaId),
      );
      if (!media && mediaId) {
        media = {
          url: 'jira-media:' + mediaId,
          kind: item.video === true ? 'video' : 'image',
          poster: '',
          host: 'jira',
          name: typeof item.name === 'string' ? item.name : '',
          attachmentId: '',
          mediaId: mediaId,
        };
        files.push(media);
      }
      if (!media) {
        return;
      }
      parts.push({
        kind: 'media',
        url: media.url,
        width: jiraMediaSize(item.width),
        height: jiraMediaSize(item.height),
      });
    });
    return parts;
  }

  function beginJiraEdit(parentId, replyId, url) {
    closeJiraAuth();
    jiraTicket += 1;
    jiraSearchTicket += 1;
    window.clearTimeout(jiraSearchTimer);
    jiraBusy = false;
    jiraLoading = true;
    jiraMode = 'edit';
    jiraParentId = parentId;
    jiraReplyId = replyId;
    jiraIssueUrl = url;
    jiraIssueKey = '';
    jiraOriginIds = [];
    jiraEpic = null;
    jiraSaved = [];
    jiraMedia = [];
    jiraRow = [];
    jiraMediaDrag = '';
    jiraType = 'Bug';
    paintJiraType();
    if (jiraSearch) {
      jiraSearch.value = '';
    }
    if (jiraTitle) {
      jiraTitle.value = '';
    }
    if (jiraBody) {
      jiraBody.replaceChildren();
    }
    if (jiraHits) {
      jiraHits.replaceChildren();
    }
    if (jiraCreateCard) {
      jiraCreateCard.style.width = '';
      jiraCreateCard.style.height = '';
    }
    paintJiraFiles();
    paintJiraEpic();
    setJiraHeading('Читаю задачу…');
    if (jiraCreate) {
      jiraCreate.hidden = false;
      jiraCreate.scrollTop = 0;
    }
    if (jiraForm) {
      jiraForm.scrollTop = 0;
    }
    syncJiraSave();
    syncJiraShade();
    vscode.postMessage({ type: 'openJiraEdit', parentId: parentId, url: url, ticket: jiraTicket });
  }

  function applyJiraEdit(message) {
    if (message.ticket !== jiraTicket) {
      return;
    }
    closeJiraAuth();
    if (message.ok !== true) {
      const parentId = jiraParentId;
      const replyId = jiraReplyId;
      const url = jiraIssueUrl;
      const anchor = taskAnchor;
      const fallback = message.fallback === true;
      const notice = typeof message.notice === 'string' ? message.notice : '';
      closeJiraCreate();
      if (fallback && parentId && url) {
        taskParentId = parentId;
        taskReplyId = replyId;
        taskAnchor = anchor;
        if (taskMenu) {
          taskMenu.dataset.url = url;
        }
        openTaskPanel(anchor);
      }
      if (notice) {
        showNotice(notice, 'error');
      }
      return;
    }
    jiraLoading = false;
    jiraBusy = false;
    jiraMode = 'edit';
    jiraParentId = typeof message.parentId === 'string' ? message.parentId : jiraParentId;
    jiraIssueKey = typeof message.issueKey === 'string' ? message.issueKey : '';
    jiraIssueUrl = typeof message.issueUrl === 'string' ? message.issueUrl : jiraIssueUrl;
    jiraSaved = takeJiraEpics(message.epics);
    const picked = takeJiraEpics(message.epic ? [message.epic] : []);
    jiraEpic = picked[0] || null;
    if (jiraEpic && !jiraSaved.some((item) => item.url === jiraEpic.url)) {
      jiraSaved = [jiraEpic].concat(jiraSaved);
    }
    if (jiraSearch) {
      jiraSearch.value = '';
    }
    if (jiraTitle) {
      jiraTitle.value = typeof message.title === 'string' ? message.title : '';
    }
    const files = takeJiraIssueFiles(message.files);
    jiraRow = files.slice();
    jiraOriginIds = files.map((item) => item.attachmentId);
    const parts = takeJiraIssueParts(message.parts, files);
    jiraMedia = files.concat(takeJiraMedia(message.media));
    paintJiraBody(parts);
    paintJiraFiles();
    jiraType = typeof message.issueType === 'string' && message.issueType ? message.issueType : 'Bug';
    paintJiraType();
    if (jiraCreateCard) {
      jiraCreateCard.style.width = '';
      jiraCreateCard.style.height = '';
    }
    paintJiraEpic();
    paintJiraHits(jiraSaved, true);
    setJiraHeading(jiraIssueKey ? 'Задача ' + jiraIssueKey : 'Задача в эпик');
    if (jiraCreate) {
      jiraCreate.hidden = false;
      jiraCreate.scrollTop = 0;
    }
    const textAnchor = jiraTitle ? jiraTitle.previousElementSibling : jiraBodyLabel;
    if (jiraForm && textAnchor) {
      jiraForm.scrollTop = Math.max(0, textAnchor.offsetTop - 8);
    }
    syncJiraSave();
    syncJiraShade();
    resetJiraHistory();
    if (jiraTitle) {
      jiraTitle.focus();
    }
  }

  function syncJiraShade() {
    if (jiraCreate && jiraCreateBar && jiraCreateThumb) {
      updateOverlay(jiraCreate, jiraCreateBar, jiraCreateThumb);
    }
    if (jiraForm && jiraFormBar && jiraFormThumb) {
      updateOverlay(jiraForm, jiraFormBar, jiraFormThumb);
    }
    if (jiraBody && jiraBodyBar && jiraBodyThumb) {
      updateOverlay(jiraBody, jiraBodyBar, jiraBodyThumb);
    }
  }

  function submitJiraAuth() {
    if (jiraBusy || !jiraEmail || !jiraToken || !jiraSite || !jiraParentId) {
      return;
    }
    if (!jiraEmail.value.trim() || !jiraToken.value.trim() || !jiraSite.value.trim()) {
      return;
    }
    jiraBusy = true;
    syncJiraAuth();
    vscode.postMessage({
      type: 'saveJiraAuth',
      parentId: jiraParentId,
      email: jiraEmail.value.trim(),
      token: jiraToken.value.trim(),
      site: jiraSite.value.trim(),
    });
  }

  function queueJiraSearch() {
    window.clearTimeout(jiraSearchTimer);
    if (!jiraSearch || jiraBusy) {
      return;
    }
    const query = jiraSearch.value.trim();
    if (!query) {
      jiraSearchTicket += 1;
      paintJiraHits(jiraSaved, true);
      return;
    }
    jiraSearchTimer = window.setTimeout(() => {
      jiraSearchTicket += 1;
      vscode.postMessage({ type: 'searchJiraEpics', query: query, ticket: jiraSearchTicket });
    }, 300);
  }

  function takeJiraMedia(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    const seen = new Set();
    const items = [];
    raw.forEach((item) => {
      if (!item || (item.kind !== 'image' && item.kind !== 'video') || item.host !== 'discord') {
        return;
      }
      if (typeof item.url !== 'string' || !/^https:\/\/\S+$/.test(item.url) || seen.has(item.url)) {
        return;
      }
      seen.add(item.url);
      items.push({
        url: item.url,
        kind: item.kind,
        poster: typeof item.poster === 'string' ? item.poster : '',
        host: 'discord',
        name: '',
        attachmentId: '',
        mediaId: '',
      });
    });
    return items;
  }

  function jiraBodyText() {
    return readJiraParts().reduce((sum, part) => sum + (part.kind === 'text' ? part.text : ''), '');
  }

  function readJiraParts() {
    const parts = [];
    let text = '';
    const flush = () => {
      parts.push({ kind: 'text', text: text });
      text = '';
    };
    const walk = (node) => {
      node.childNodes.forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          text += child.textContent || '';
          return;
        }
        if (child.nodeName === 'BR') {
          text += '\n';
          return;
        }
        if (child.nodeType === Node.ELEMENT_NODE && child.classList.contains('bf-jira-inline')) {
          flush();
          const width = Number(child.dataset.width);
          const height = Number(child.dataset.height);
          parts.push({
            kind: 'media',
            url: child.dataset.url || '',
            width: Number.isFinite(width) ? width : 0,
            height: Number.isFinite(height) ? height : 0,
          });
          return;
        }
        if (child.nodeName === 'DIV' || child.nodeName === 'P') {
          if (!jiraImageWrap(child) && text.length > 0 && !text.endsWith('\n')) {
            text += '\n';
          }
          walk(child);
          return;
        }
        walk(child);
      });
    };
    if (jiraBody) {
      walk(jiraBody);
    }
    flush();
    return tightenJiraParts(parts);
  }

  function jiraBreakText(value) {
    const text = String(value || '');
    if (!text) {
      return true;
    }
    if (/[^\s\u00a0]/.test(text)) {
      return false;
    }
    return /[\n\r]/.test(text) || /^[\u00a0]*$/.test(text);
  }

  function tightenJiraParts(parts) {
    const out = [];
    parts.forEach((part, index) => {
      if (part.kind === 'text' && jiraBreakText(part.text)) {
        const prev = out[out.length - 1];
        const next = parts.slice(index + 1).find((item) => item.kind === 'media' || (item.kind === 'text' && !jiraBreakText(item.text)));
        if (prev && prev.kind === 'media' && next && next.kind === 'media') {
          return;
        }
      }
      const last = out[out.length - 1];
      if (part.kind === 'text' && last && last.kind === 'text') {
        last.text += part.text;
        return;
      }
      out.push(part.kind === 'text' ? { kind: 'text', text: part.text } : part);
    });
    return out;
  }

  function jiraGapNode(node) {
    if (!node) {
      return false;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      return jiraBreakText(node.textContent);
    }
    if (node.nodeName === 'BR') {
      return true;
    }
    if ((node.nodeName === 'DIV' || node.nodeName === 'P') && !node.classList.contains('bf-jira-inline')) {
      return Array.from(node.childNodes).every((child) => jiraGapNode(child));
    }
    return false;
  }

  function jiraImageWrap(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE || node.classList.contains('bf-jira-inline')) {
      return false;
    }
    if (node.nodeName !== 'DIV' && node.nodeName !== 'P') {
      return false;
    }
    return Array.from(node.childNodes).every((child) => jiraGapNode(child) || isJiraInline(child) || jiraImageWrap(child));
  }

  function nodesBetween(start, end) {
    const nodes = [];
    let node = start.nextSibling;
    if (!node && start.parentNode && start.parentNode !== jiraBody) {
      node = start.parentNode.nextSibling;
    }
    let guard = 0;
    while (node && node !== end && guard < 200) {
      guard += 1;
      if (node.contains(end)) {
        node = node.firstChild;
        continue;
      }
      nodes.push(node);
      node = node.nextSibling || (node.parentNode && node.parentNode !== jiraBody ? node.parentNode.nextSibling : null);
    }
    return nodes;
  }

  function closeJiraImageGaps() {
    if (!jiraBody) {
      return;
    }
    for (let pass = 0; pass < 8; pass += 1) {
      let changed = false;
      Array.from(jiraBody.querySelectorAll('div, p')).forEach((el) => {
        if (!jiraBody.contains(el) || el.classList.contains('bf-jira-inline')) {
          return;
        }
        const kids = Array.from(el.childNodes);
        if (!kids.length) {
          el.remove();
          changed = true;
          return;
        }
        if (kids.every((child) => jiraGapNode(child) || isJiraInline(child))) {
          el.replaceWith(...kids);
          changed = true;
        }
      });
      const images = Array.from(jiraBody.querySelectorAll('.bf-jira-inline'));
      for (let i = 0; i < images.length - 1; i += 1) {
        const between = nodesBetween(images[i], images[i + 1]);
        if (between.length && between.every((node) => jiraGapNode(node))) {
          between.forEach((node) => {
            if (node.isConnected) {
              node.remove();
            }
          });
          changed = true;
        }
      }
      if (!changed) {
        return;
      }
    }
  }

  function jiraMeasure(node) {
    if (!node) {
      return 0;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || '').length;
    }
    if (isJiraInline(node) || node.nodeName === 'BR') {
      return 1;
    }
    let size = 0;
    node.childNodes.forEach((child) => {
      size += jiraMeasure(child);
    });
    return size;
  }

  function jiraCaret() {
    const selection = window.getSelection();
    if (!jiraBody || !selection || selection.rangeCount === 0) {
      return null;
    }
    const anchor = selection.anchorNode;
    if (!anchor || !jiraBody.contains(anchor)) {
      return null;
    }
    const anchorOffset = selection.anchorOffset;
    let offset = 0;
    const visit = (node) => {
      if (node === anchor) {
        if (node.nodeType === Node.TEXT_NODE) {
          offset += Math.max(0, Math.min(anchorOffset, (node.textContent || '').length));
          return true;
        }
        const kids = node.childNodes;
        for (let i = 0; i < anchorOffset && i < kids.length; i += 1) {
          offset += jiraMeasure(kids[i]);
        }
        return true;
      }
      if (node.nodeType === Node.TEXT_NODE) {
        offset += (node.textContent || '').length;
        return false;
      }
      if (isJiraInline(node)) {
        offset += 1;
        return node.contains(anchor);
      }
      if (node.nodeName === 'BR') {
        offset += 1;
        return false;
      }
      for (const child of node.childNodes) {
        if (visit(child)) {
          return true;
        }
      }
      return false;
    };
    return visit(jiraBody) ? offset : null;
  }

  function placeJiraCaret(offset) {
    if (!jiraBody) {
      return;
    }
    jiraBody.focus();
    const selection = window.getSelection();
    if (!selection) {
      return;
    }
    const range = document.createRange();
    let left = typeof offset === 'number' && offset >= 0 ? offset : Number.MAX_SAFE_INTEGER;
    const visit = (node) => {
      if (node !== jiraBody && isJiraInline(node)) {
        if (left <= 0) {
          range.setStartBefore(node);
          range.collapse(true);
          return true;
        }
        left -= 1;
        return false;
      }
      if (node.nodeType === Node.TEXT_NODE) {
        const length = (node.textContent || '').length;
        if (left <= length) {
          range.setStart(node, left);
          range.collapse(true);
          return true;
        }
        left -= length;
        return false;
      }
      if (node.nodeName === 'BR') {
        if (left <= 0) {
          range.setStartBefore(node);
          range.collapse(true);
          return true;
        }
        left -= 1;
        return false;
      }
      for (const child of node.childNodes) {
        if (visit(child)) {
          return true;
        }
      }
      return false;
    };
    if (!visit(jiraBody)) {
      range.selectNodeContents(jiraBody);
      range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function jiraHistoryKey(parts) {
    return parts
      .map((part) => (part.kind === 'text' ? 't:' + part.text : 'm:' + part.url + ':' + part.width + ':' + part.height))
      .join('\u0000');
  }

  function touchJiraCaret() {
    const current = jiraHistory[jiraHistoryAt];
    if (!current || jiraHistoryLock) {
      return;
    }
    const caret = jiraCaret();
    if (caret !== null) {
      current.caret = caret;
    }
  }

  function commitJiraHistory() {
    if (jiraHistoryLock || !jiraBody) {
      return;
    }
    closeJiraImageGaps();
    const parts = readJiraParts();
    const caret = jiraCaret();
    const key = jiraHistoryKey(parts);
    const current = jiraHistory[jiraHistoryAt];
    if (current && current.key === key) {
      if (caret !== null) {
        current.caret = caret;
      }
      return;
    }
    jiraHistory = jiraHistory.slice(0, jiraHistoryAt + 1);
    jiraHistory.push({ key: key, parts: parts, caret: caret === null ? jiraMeasure(jiraBody) : caret });
    if (jiraHistory.length > 100) {
      jiraHistory.splice(0, jiraHistory.length - 100);
    }
    jiraHistoryAt = jiraHistory.length - 1;
  }

  function resetJiraHistory() {
    jiraHistory = [];
    jiraHistoryAt = -1;
    jiraComposeOpen = false;
    commitJiraHistory();
  }

  function showJiraHistory(index) {
    const snap = jiraHistory[index];
    if (!snap) {
      return;
    }
    jiraHistoryAt = index;
    jiraHistoryLock = true;
    paintJiraBody(snap.parts);
    placeJiraCaret(snap.caret);
    jiraHistoryLock = false;
    syncJiraSave();
    syncJiraShade();
  }

  function undoJiraHistory() {
    if (jiraUndoGuard || jiraHistoryLock || jiraBusy || jiraLoading || jiraHistoryAt <= 0) {
      return;
    }
    jiraUndoGuard = true;
    queueMicrotask(() => {
      jiraUndoGuard = false;
    });
    showJiraHistory(jiraHistoryAt - 1);
  }

  function redoJiraHistory() {
    if (jiraUndoGuard || jiraHistoryLock || jiraBusy || jiraLoading || jiraHistoryAt >= jiraHistory.length - 1) {
      return;
    }
    jiraUndoGuard = true;
    queueMicrotask(() => {
      jiraUndoGuard = false;
    });
    showJiraHistory(jiraHistoryAt + 1);
  }

  function breakJiraLine() {
    if (jiraLineGuard || jiraBusy || jiraLoading) {
      return;
    }
    jiraLineGuard = true;
    queueMicrotask(() => {
      jiraLineGuard = false;
    });
    touchJiraCaret();
    insertJiraText('\n');
    commitJiraHistory();
    syncJiraSave();
    syncJiraShade();
  }

  function paintJiraBody(parts) {
    if (!jiraBody) {
      return;
    }
    jiraBody.replaceChildren();
    parts.forEach((part) => {
      if (part.kind === 'text') {
        jiraBody.append(document.createTextNode(part.text));
        return;
      }
      const item = jiraMedia.find((media) => media.url === part.url);
      if (item) {
        jiraBody.append(jiraInlineBlock(item, part.width, part.height));
      }
    });
    closeJiraImageGaps();
  }

  function paintFileList(host, items, offer) {
    if (!host) {
      return;
    }
    host.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('p');
      empty.className = 'bf-jira-file-empty';
      empty.textContent = offer ? 'Нет файлов' : 'Нет вложений';
      host.append(empty);
      return;
    }
    items.forEach((item) => {
      host.append(jiraFileSquare(item, offer));
    });
  }

  function paintJiraFiles() {
    const offers = jiraOffers();
    paintFileList(jiraFiles, jiraRow, false);
    paintFileList(jiraOfferFiles, offers, true);
    if (jiraOffersBlock) {
      jiraOffersBlock.hidden = offers.length === 0 && jiraMode !== 'edit';
    }
    syncJiraShade();
  }

  function jiraOffers() {
    return jiraMedia.filter((item) => item.host !== 'jira' && !jiraRow.some((row) => row.url === item.url));
  }

  function jiraPreview(item) {
    const poster = typeof item.poster === 'string' ? item.poster : '';
    if (/^data:image\/[a-z0-9.+-]+;base64,/i.test(poster) || /^https:\/\/\S+$/.test(poster)) {
      return poster;
    }
    if (item.kind !== 'video' && item.host !== 'jira' && /^https:\/\/\S+$/.test(item.url)) {
      return item.url;
    }
    return '';
  }

  function jiraX(label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bf-jira-x';
    button.setAttribute('aria-label', label);
    button.append(mediaGlyph(NOTICE_CLOSE, '12'));
    return button;
  }

  function jiraFileFace(item, preview, large) {
    if (preview) {
      const image = document.createElement('img');
      image.alt = '';
      image.draggable = false;
      image.src = preview;
      return image;
    }
    if (item.kind === 'video') {
      return mediaGlyph(PLAY_LARGE, large ? '28' : '16');
    }
    const name = document.createElement('span');
    name.className = 'bf-jira-file-name';
    name.textContent = item.name || 'Файл';
    return name;
  }

  function jiraFileSquare(item, offer) {
    const square = document.createElement('div');
    square.className = 'bf-jira-file';
    if (offer) {
      square.classList.add('is-offer');
    }
    square.draggable = !jiraBusy && !jiraLoading;
    const video = item.kind === 'video';
    square.setAttribute(
      'aria-label',
      offer ? (video ? 'Добавить видео с бага' : 'Добавить изображение с бага') : item.name || (video ? 'Видео' : 'Изображение'),
    );
    if (offer) {
      square.title = 'Нажмите, чтобы прикрепить к задаче';
    }
    const preview = jiraPreview(item);
    const face = jiraFileFace(item, preview, false);
    if (preview && video && face instanceof HTMLImageElement) {
      face.addEventListener('error', () => {
        face.replaceWith(mediaGlyph(PLAY_LARGE, '16'));
      });
    }
    square.append(face);
    if (!offer) {
      const close = jiraX('Убрать из вложений');
      close.addEventListener('pointerdown', (event) => {
        event.stopPropagation();
      });
      close.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        jiraRow = jiraRow.filter((media) => media.url !== item.url);
        paintJiraFiles();
        syncJiraSave();
      });
      square.append(close);
    }
    square.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('.bf-jira-x')) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (offer) {
        if (jiraBusy || jiraLoading || jiraRow.some((media) => media.url === item.url)) {
          return;
        }
        jiraRow = jiraRow.concat([item]);
        paintJiraFiles();
        syncJiraSave();
        return;
      }
      openJiraMedia(jiraRow, item);
    });
    square.addEventListener('dragstart', (event) => {
      if (event.target instanceof Element && event.target.closest('.bf-jira-x')) {
        event.preventDefault();
        return;
      }
      jiraMediaDrag = item.url;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'copy';
        event.dataTransfer.setData('text/plain', item.url);
      }
    });
    square.addEventListener('dragend', () => {
      jiraMediaDrag = '';
    });
    return square;
  }

  function jiraInlineBlock(item, width, height) {
    const block = document.createElement('div');
    block.className = 'bf-jira-inline';
    block.contentEditable = 'false';
    block.dataset.url = item.url;
    block.dataset.width = String(jiraMediaSize(width));
    block.dataset.height = String(jiraMediaSize(height));
    const preview = jiraPreview(item);
    if (!preview) {
      block.classList.add('is-plate');
      block.append(jiraFileFace(item, '', true));
    } else {
      const image = document.createElement('img');
      image.alt = '';
      image.draggable = false;
      image.src = preview;
      image.addEventListener('load', () => {
        const naturalWidth = image.naturalWidth;
        const naturalHeight = image.naturalHeight;
        if (naturalWidth > 0 && naturalHeight > 0) {
          block.dataset.width = String(Math.max(1, Math.round((150 * naturalWidth) / naturalHeight)));
          block.dataset.height = '150';
        }
      });
      image.addEventListener('error', () => {
        block.classList.add('is-plate');
        image.replaceWith(jiraFileFace(item, '', true));
        block.dataset.width = String(jiraMediaSize(width));
        block.dataset.height = String(jiraMediaSize(height));
      });
      block.append(image);
    }
    const close = jiraX('Убрать из текста');
    close.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
    });
    close.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      removeJiraInline(block);
    });
    block.append(close);
    block.addEventListener('pointerdown', (event) => {
      if (event.target instanceof Element && event.target.closest('.bf-jira-x')) {
        return;
      }
      event.preventDefault();
    });
    block.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('.bf-jira-x')) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      openJiraMedia(jiraInlineItems(), item);
    });
    return block;
  }

  function jiraInlineItems() {
    if (!jiraBody) {
      return [];
    }
    return Array.from(jiraBody.querySelectorAll('.bf-jira-inline'))
      .map((node) => jiraMedia.find((media) => media.url === node.dataset.url))
      .filter((media) => Boolean(media));
  }

  function openJiraMedia(items, item) {
    const list = items.filter((media) => media && media.url);
    const index = list.findIndex((media) => media.url === item.url);
    openMediaShade(list, index < 0 ? 0 : index);
  }

  function isJiraInline(node) {
    return Boolean(node && node.nodeType === Node.ELEMENT_NODE && node.classList.contains('bf-jira-inline'));
  }

  function removeJiraInline(block) {
    const prev = block.previousSibling;
    const next = block.nextSibling;
    block.remove();
    if (prev && next && !isJiraInline(prev) && !isJiraInline(next)) {
      if (prev.nodeType === Node.TEXT_NODE && next.nodeType === Node.TEXT_NODE) {
        prev.textContent = (prev.textContent || '') + (next.textContent || '');
        next.remove();
      } else if (prev.nodeType === Node.ELEMENT_NODE && next.nodeType === Node.ELEMENT_NODE) {
        while (next.firstChild) {
          prev.append(next.firstChild);
        }
        next.remove();
      }
    }
    syncJiraSave();
    syncJiraShade();
    commitJiraHistory();
  }

  function insertJiraMedia(url, x, y) {
    if (!jiraBody || jiraBusy || jiraLoading) {
      return;
    }
    const item = jiraMedia.find((media) => media.url === url);
    if (!item || jiraBody.querySelector('.bf-jira-inline[data-url="' + CSS.escape(item.url) + '"]')) {
      return;
    }
    touchJiraCaret();
    const block = jiraInlineBlock(item);
    const pos = document.caretPositionFromPoint(x, y);
    const node = pos && jiraBody.contains(pos.offsetNode) ? pos.offsetNode : null;
    const host = node ? (node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement) : null;
    const inline = host && host.closest ? host.closest('.bf-jira-inline') : null;
    if (inline && jiraBody.contains(inline)) {
      const rect = inline.getBoundingClientRect();
      inline.insertAdjacentElement(y > rect.top + rect.height / 2 ? 'afterend' : 'beforebegin', block);
    } else if (node && node.nodeType === Node.TEXT_NODE) {
      const range = document.createRange();
      const length = node.textContent ? node.textContent.length : 0;
      range.setStart(node, Math.max(0, Math.min(pos.offset, length)));
      range.collapse(true);
      range.insertNode(block);
    } else if (host && jiraBody.contains(host)) {
      host.insertBefore(block, host.childNodes[pos.offset] || null);
    } else {
      jiraBody.append(block);
    }
    if (item.host !== 'jira' && !jiraRow.some((row) => row.url === item.url)) {
      jiraRow = jiraRow.concat([item]);
      paintJiraFiles();
    }
    syncJiraSave();
    syncJiraShade();
    commitJiraHistory();
    requestAnimationFrame(() => {
      if (!jiraBody || !jiraCreate || jiraCreate.hidden || jiraHistoryLock) {
        return;
      }
      commitJiraHistory();
    });
  }

  function insertJiraText(text) {
    if (!jiraBody || !text) {
      return;
    }
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || !jiraBody.contains(selection.anchorNode)) {
      jiraBody.append(document.createTextNode(text));
      return;
    }
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function jiraMediaPayload(item, width, height) {
    return {
      kind: 'media',
      host: item.host === 'jira' ? 'jira' : 'discord',
      url: item.host === 'jira' ? '' : item.url,
      attachmentId: item.attachmentId || '',
      mediaId: item.mediaId || '',
      name: item.name || '',
      video: item.kind === 'video',
      width: jiraMediaSize(width),
      height: jiraMediaSize(height),
    };
  }

  function jiraDropPayload() {
    const still = new Set();
    const mark = (item) => {
      if (item && item.attachmentId) {
        still.add(item.attachmentId);
      }
    };
    jiraRow.forEach(mark);
    readJiraParts().forEach((part) => {
      if (part.kind === 'media') {
        mark(jiraMedia.find((media) => media.url === part.url));
      }
    });
    return jiraOriginIds
      .filter((id) => !still.has(id))
      .map((id) => {
        const item = jiraMedia.find((media) => media.attachmentId === id);
        return { attachmentId: id, name: item && item.name ? item.name : id };
      });
  }

  function submitJiraCreate() {
    if (jiraBusy || jiraLoading || !jiraEpic || !jiraTitle || !jiraBody || !jiraParentId) {
      return;
    }
    const title = jiraTitle.value.trim();
    const parts = readJiraParts();
    const body = parts.reduce((sum, part) => sum + (part.kind === 'text' ? part.text : ''), '').trim();
    const hasInline = parts.some((part) => part.kind === 'media');
    if (!title || (!body && !(jiraMode === 'edit' && hasInline))) {
      return;
    }
    jiraBusy = true;
    syncJiraSave();
    const payloadParts = parts
      .map((part) => {
        if (part.kind === 'text') {
          return { kind: 'text', text: part.text };
        }
        const item = jiraMedia.find((media) => media.url === part.url);
        return item ? jiraMediaPayload(item, part.width, part.height) : null;
      })
      .filter(Boolean);
    if (jiraMode === 'edit') {
      vscode.postMessage({
        type: 'updateJiraIssue',
        parentId: jiraParentId,
        issueUrl: jiraIssueUrl,
        url: jiraEpic.url,
        title: title,
        body: body,
        parts: payloadParts,
        attach: jiraRow.map((item) => jiraMediaPayload(item, 0, 0)),
        drop: jiraDropPayload(),
        issueType: jiraType,
        ticket: jiraTicket,
      });
      return;
    }
    vscode.postMessage({
      type: 'createJiraIssue',
      parentId: jiraParentId,
      url: jiraEpic.url,
      title: title,
      body: body,
      parts: parts.map((part) =>
        part.kind === 'text'
          ? { kind: 'text', text: part.text }
          : { kind: 'media', url: part.url, width: part.width, height: part.height },
      ),
      attach: jiraRow.map((item) => item.url),
      issueType: jiraType,
      ticket: jiraTicket,
    });
  }

  function onJiraResult(message) {
    const notice = typeof message.notice === 'string' ? message.notice : '';
    if (notice) {
      showNotice(notice, 'error');
    }
    if (message.ticket !== jiraTicket) {
      return;
    }
    jiraBusy = false;
    if (message.accepted === true) {
      closeJiraCreate();
      return;
    }
    syncJiraSave();
    if (!jiraSearch || !jiraSearch.value.trim()) {
      paintJiraHits(jiraSaved, true);
    }
  }

  function onFixClick(button) {
    const talk = button.closest('.talk');
    const main = button.closest('.talk-main');
    if (!talk || !main || button.classList.contains('is-loading')) {
      return;
    }
    const follow = main.querySelector(':scope > .follow.fix-thread');
    if (follow) {
      setFixOpen(button, follow.hidden);
      return;
    }
    const url = button.dataset.url || '';
    const id = talk.dataset.id || '';
    if (!url || !id) {
      return;
    }
    button.classList.add('is-loading');
    button.setAttribute('aria-busy', 'true');
    const wait = ensureFixWait(button);
    wait.hidden = false;
    vscode.postMessage({ type: 'loadFix', id: id, url: url });
  }

  function ensureFixWait(button) {
    const line = button.parentElement;
    const found = line && line.querySelector(':scope > .talk-fix-wait');
    if (found) {
      return found;
    }
    const wait = document.createElement('span');
    wait.className = 'talk-fix-wait';
    wait.hidden = true;
    wait.setAttribute('aria-hidden', 'true');
    const spin = document.createElement('span');
    spin.className = 'spinner';
    wait.append(spin);
    button.insertAdjacentElement('afterend', wait);
    return wait;
  }

  function ensureFixCaret(button) {
    const found = button.querySelector(':scope > .fix-caret');
    if (found) {
      return found;
    }
    const caret = document.createElement('span');
    caret.className = 'chevron fix-caret';
    caret.append(caretIcon());
    button.append(caret);
    caret.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const follow = button.closest('.talk-main')?.querySelector(':scope > .follow.fix-thread');
      if (!follow) {
        return;
      }
      setFixOpen(button, follow.hidden);
    });
    return caret;
  }

  function setFixOpen(button, open) {
    const talk = button.closest('.talk');
    const main = button.closest('.talk-main');
    const follow = main && main.querySelector(':scope > .follow.fix-thread');
    if (!follow) {
      return;
    }
    follow.hidden = !open;
    if (talk) {
      talk.classList.toggle('is-open', open);
    }
    const caret = button.querySelector(':scope > .fix-caret');
    if (caret) {
      caret.classList.toggle('is-collapsed', !open);
    }
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    const replies = follow.querySelector(':scope > .replies');
    if (replies && open) {
      layoutElbows(replies);
    }
    const box = button.closest('.replies') || chips;
    if (box) {
      layoutElbows(box);
    }
    updateBar();
  }

  function safeAvatar(url) {
    return typeof url === 'string' && /^https:\/\/cdn\.discordapp\.com\/\S+$/.test(url) ? url : '';
  }

  function showFixBody(message) {
    const id = typeof message.id === 'string' ? message.id : '';
    if (!id || !chips) {
      return;
    }
    const talks = Array.from(chips.querySelectorAll('.talk.is-fix')).filter((node) => node.dataset.id === id);
    talks.forEach((talk) => {
      const button = talk.querySelector('.talk-fix');
      const main = talk.querySelector('.talk-main');
      const wait = talk.querySelector('.talk-fix-wait');
      if (button) {
        button.classList.remove('is-loading');
        button.removeAttribute('aria-busy');
      }
      if (wait) {
        wait.hidden = true;
      }
      if (!button || !main || message.ok !== true) {
        return;
      }
      let follow = main.querySelector(':scope > .follow.fix-thread');
      if (!follow) {
        follow = document.createElement('div');
        follow.className = 'follow fix-thread is-open has-replies';
        const box = document.createElement('div');
        box.className = 'replies';
        box.append(
          replyElement({
            id: 'fix-' + id,
            name: typeof message.name === 'string' && message.name.trim() ? message.name.trim() : '—',
            avatar: safeAvatar(message.avatar),
            text: typeof message.text === 'string' ? message.text : '',
          }),
        );
        follow.append(box);
        main.append(follow);
        layoutElbows(box);
      }
      ensureFixCaret(button);
      setFixOpen(button, true);
    });
    if (message.ok !== true) {
      showNotice('Не удалось загрузить сообщение', 'error');
    }
  }

  function iconButton(className, label, pathD, width) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.title = label;
    button.setAttribute('aria-label', label);
    const icon = svg('0 0 24 24', width, width);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathD);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    button.append(icon);
    return button;
  }

  function chatButton(id, tone) {
    const button = iconButton('bf-chat', 'Ответить', CHAT_ICON, '16');
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      const kind = tone === 'idea' || tone === 'talk' ? tone : 'error';
      const dialogOn = !!(talkDialog && talkDialog.checked);
      let dialogAction = 'replace';
      if (event.ctrlKey || event.metaKey) {
        const index = replyTargets.findIndex((item) => item.id === id);
        if (index >= 0) {
          replyTargets.splice(index, 1);
          dialogAction = 'remove';
        } else {
          replyTargets.push({ id: id, tone: kind, n: nextTargetNumber(kind) });
          dialogAction = 'add';
        }
      } else {
        replyTargets = [{ id: id, tone: kind, n: 1 }];
      }
      paintTargets();
      if (dialogOn && dialogAllowed()) {
        if (dialogAction === 'add') {
          appendDialog(id);
        } else if (dialogAction === 'replace') {
          fillDialog();
        }
      }
      syncDialogAvailability();
    });
    return button;
  }

  function paintTargets() {
    syncReplyMarks();
    if (talkTargets) {
      talkTargets.replaceChildren();
      if (replyTargets.length === 0) {
        talkTargets.hidden = true;
      } else {
        talkTargets.hidden = false;
        const lead = document.createElement('span');
        lead.textContent = 'Отвечаем на';
        talkTargets.append(lead);
        const single = replyTargets.length === 1;
        replyTargets.forEach((target) => {
          const label = single ? KIND[target.tone].one : KIND[target.tone].item + '-' + target.n;
          talkTargets.append(targetChip(target, label));
        });
      }
    }
    syncFixAvailability();
    paintThanks();
    syncSpark('talk');
  }

  const LITNET_PROFILE = 'https://litnet.com/ru/';

  function thanksProfiles() {
    const seen = new Set();
    const profiles = [];
    replyTargets.forEach((item) => {
      const node = channelNode(item.id);
      if (!node) {
        return;
      }
      const id = String(node.dataset.profileId || '').trim();
      const name = String(node.dataset.profileName || '').trim();
      if (!id || !name || seen.has(id)) {
        return;
      }
      seen.add(id);
      profiles.push({
        id: id,
        name: name,
        alias: String(node.dataset.profileAlias || '').trim(),
      });
    });
    return profiles;
  }

  function paintThanksIcon() {
    if (!talkThanksIcon || talkThanksIcon.firstChild) {
      return;
    }
    const icon = svg('0 0 24 24', '16', '16');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', LIKE_FILL);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    talkThanksIcon.append(icon);
  }

  function thanksChip(profile) {
    const alias = profile.alias;
    const node = document.createElement(alias ? 'button' : 'span');
    node.className = 'bf-talk-thanks-chip';
    node.textContent = profile.name;
    node.title = alias ? profile.name + ' · ' + alias : profile.name;
    if (!alias) {
      return node;
    }
    node.type = 'button';
    node.addEventListener('click', (event) => {
      event.preventDefault();
      vscode.postMessage({
        type: 'confirmOpenLinkUrl',
        url: LITNET_PROFILE + encodeURIComponent(alias),
      });
    });
    return node;
  }

  function paintThanks() {
    if (!talkThanksRow || !talkThanksChips) {
      return;
    }
    const releaseOn = canWriteFix && !!(talkFix && talkFix.checked);
    const thanksOn = !!(talkThanks && talkThanks.checked && !talkThanks.disabled);
    const profiles = releaseOn && thanksOn ? thanksProfiles() : [];
    paintThanksIcon();
    talkThanksRow.hidden = profiles.length === 0;
    talkThanksChips.replaceChildren(...profiles.map(thanksChip));
  }

  function syncReplyMarks() {
    const ids = new Set(replyTargets.map((item) => item.id));
    chips.querySelectorAll(':scope > .report, :scope > .talk.is-channel').forEach((node) => {
      node.classList.toggle('is-reply', ids.has(node.dataset.id || ''));
    });
  }

  function nextTargetNumber(kind) {
    let max = 0;
    replyTargets.forEach((item) => {
      if (item.tone === kind && item.n > max) {
        max = item.n;
      }
    });
    return max + 1;
  }

  function targetChip(target, label) {
    const chip = document.createElement('span');
    chip.className = 'bf-talk-chip is-' + (target.tone === 'idea' || target.tone === 'talk' ? target.tone : 'error');
    chip.append(targetLink(label), targetClose(target.id));
    chip.addEventListener('click', (event) => {
      event.preventDefault();
      flashChip(target.id);
    });
    return chip;
  }

  function targetLink(label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bf-talk-link';
    button.textContent = label;
    return button;
  }

  function targetClose(id) {
    const button = iconButton('bf-talk-x', 'Убрать', NOTICE_CLOSE, '14');
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      replyTargets = replyTargets.filter((item) => item.id !== id);
      paintTargets();
      syncDialogAvailability();
    });
    return button;
  }

  function channelNode(id) {
    const selector =
      ':scope > .report[data-id="' + cssEscape(id) + '"], :scope > .talk[data-id="' + cssEscape(id) + '"]';
    if (page === 'fixes' && fixesChips) {
      const fix = fixesChips.querySelector(selector);
      if (fix) {
        return fix;
      }
    }
    const bag = chips.querySelector(selector);
    if (bag) {
      return bag;
    }
    return fixesChips ? fixesChips.querySelector(selector) : null;
  }

  function flashChip(id) {
    const node = channelNode(id);
    const target = replyTargets.find((item) => item.id === id);
    if ((!node || node.hidden) && target && target.tone === 'idea' && !showIdeas) {
      pendingFlash = id;
      draftIdeas = true;
      commitFilters();
      return;
    }
    if ((!node || node.hidden) && target && target.tone === 'error' && !showErrors) {
      pendingFlash = id;
      draftErrors = true;
      commitFilters();
      return;
    }
    if ((!node || node.hidden) && target && target.tone === 'talk' && !showMessages) {
      pendingFlash = id;
      draftMessages = true;
      commitFilters();
      return;
    }
    if (!node) {
      return;
    }
    if (node.hidden) {
      node.hidden = false;
    }
    node.scrollIntoView({ block: 'nearest' });
    chips.querySelectorAll('.is-flash').forEach((item) => item.classList.remove('is-flash'));
    void node.offsetWidth;
    node.classList.add('is-flash');
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => node.classList.remove('is-flash'), 1200);
  }

  function pruneTargets() {
    if (!(search.bags.pending || search.bags.ran)) {
      replyTargets = replyTargets.filter((item) => channelNode(item.id));
    }
    paintTargets();
    syncDialogAvailability();
  }

  function syncTalk() {
    paintTalkSend();
    if (!talkSend || !talkInput) {
      return;
    }
    const releaseOn = canWriteFix && !!(talkFix && talkFix.checked);
    talkSend.disabled = talkBusy || !talkInput.value.trim() || !(releaseOn || canWriteMessage);
    resizeTalk();
    syncSpark('talk');
    syncSpark('talk-dialog');
  }

  function syncSpark(field) {
    const spec = textFields[field];
    if (!spec || !spec.input || !spec.button) {
      return;
    }
    const busy = textBusy.has(field);
    spec.input.disabled = busy;
    const ready = spec.reply ? replySource(field).length > 0 : !!spec.input.value.trim();
    spec.button.disabled = busy || !ready;
    spec.button.setAttribute('aria-busy', busy ? 'true' : 'false');
    paintReplySpark(field);
  }

  /** Loader on the fill sparkle until the agent returns. */
  function paintReplySpark(field) {
    const spec = textFields[field];
    if (!spec || !spec.button) {
      return;
    }
    const busy = textBusy.has(field);
    const mode = busy ? 'loader' : 'spark';
    const reply = spec.reply === true;
    spec.button.classList.toggle('is-busy', busy);
    spec.button.setAttribute('aria-label', busy ? (reply ? 'Готовлю ответ' : 'Правлю текст') : (reply ? 'Предложить ответ' : 'Править текст'));
    if (spec.button.dataset.icon === mode && spec.button.querySelector('svg')) {
      return;
    }
    const icon = svg('0 0 24 24', '18', '18');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', busy ? LOADER_ICON : SPARKLE_FILL_ICON);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    spec.button.replaceChildren(icon);
    spec.button.dataset.icon = mode;
  }

  function dialogFieldOpen(toggle, field) {
    return !!(toggle && toggle.checked && !toggle.disabled && field && !field.hidden);
  }

  function nodeReplyText(node) {
    if (!node) {
      return '';
    }
    const quote = node.querySelector('.quote');
    if (quote && quote.textContent.trim()) {
      return quote.textContent.trim();
    }
    const talk = node.querySelector('.talk-text');
    return talk ? talk.textContent.trim() : '';
  }

  function replySource(field) {
    if (field === 'talk') {
      if (dialogFieldOpen(talkDialog, talkDialogField)) {
        return talkDialogInput ? talkDialogInput.value.trim() : '';
      }
      return replyTargets
        .map((item) => nodeReplyText(channelNode(item.id)))
        .filter((text) => text.length > 0)
        .join('\n\n');
    }
    if (field === 'fix') {
      if (dialogFieldOpen(fixDialogToggle, fixDialogField)) {
        return fixDialogInput ? fixDialogInput.value.trim() : '';
      }
      return fixReportsText();
    }
    return '';
  }

  function fixReportsText() {
    const chip = releaseById.get(fixEditId);
    const reports = chip && chip.release && Array.isArray(chip.release.reports) ? chip.release.reports : [];
    const parts = [];
    reports.forEach((report) => {
      const recordId = String(report.reportId || '').trim();
      if (!recordId) {
        return;
      }
      const node = Array.from(chips.querySelectorAll(':scope > .report')).find((item) => {
        const badge = item.querySelector('.pill-id');
        return !!badge && badge.title === recordId;
      });
      const text = nodeReplyText(node);
      if (text) {
        parts.push(text);
      }
    });
    return parts.join('\n\n');
  }

  function closeTextMenus() {
    if (textMenu) {
      textMenu.hidden = true;
      textMenu.dataset.field = '';
    }
    if (textToneMenu) {
      textToneMenu.hidden = true;
    }
  }

  function placeMenu(menu, x, y) {
    menu.hidden = false;
    menu.style.left = '0px';
    menu.style.top = '0px';
    const rect = menu.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
    menu.style.left = left + 'px';
    menu.style.top = top + 'px';
  }

  function openTextMenu(button) {
    if (!textMenu || button.disabled) {
      return;
    }
    const field = button.dataset.field || '';
    if (!textFields[field]) {
      return;
    }
    if (textToneMenu) {
      textToneMenu.hidden = true;
    }
    textMenu.dataset.field = field;
    const spec = textFields[field];
    const reply = spec.reply === true;
    const own = !!(spec.input && spec.input.value.trim());
    textMenu.querySelectorAll('[data-action]').forEach((item) => {
      const action = item.dataset.action;
      if (!reply || action === 'suggest') {
        item.disabled = false;
        return;
      }
      item.disabled = !(own && (action === 'proofread' || action === 'improve'));
    });
    const rect = button.getBoundingClientRect();
    placeMenu(textMenu, rect.left, rect.bottom + 4);
  }

  function openToneMenu(anchor) {
    if (!textToneMenu || !anchor) {
      return;
    }
    const rect = anchor.getBoundingClientRect();
    textToneMenu.hidden = false;
    textToneMenu.style.left = '0px';
    textToneMenu.style.top = '0px';
    const box = textToneMenu.getBoundingClientRect();
    let left = rect.right + 4;
    if (left + box.width > window.innerWidth - 8) {
      left = Math.max(8, rect.left - box.width - 4);
    }
    const top = Math.max(8, Math.min(rect.top, window.innerHeight - box.height - 8));
    textToneMenu.style.left = left + 'px';
    textToneMenu.style.top = top + 'px';
  }

  function startRewrite(field, action, tone) {
    const spec = textFields[field];
    if (!spec || !spec.input || textBusy.has(field)) {
      return;
    }
    const reply = spec.reply === true;
    const editOwn = reply && (action === 'proofread' || action === 'improve');
    if (reply && action !== 'suggest' && !editOwn) {
      return;
    }
    const text = reply && !editOwn ? replySource(field) : spec.input.value.trim();
    if (!text) {
      return;
    }
    textRunId[field] += 1;
    textBusy.add(field);
    syncSpark(field);
    closeTextMenus();
    const message = {
      type: 'rewrite',
      field: field,
      id: textRunId[field],
      action: action,
      text: text,
    };
    if (reply && !editOwn) {
      textVariant[field] += 1;
      message.mode = 'reply';
      message.variant = textVariant[field];
      const previous = spec.input.value.trim();
      if (previous) {
        message.previous = previous;
      }
    }
    if (tone) {
      message.tone = tone;
    }
    vscode.postMessage(message);
  }

  function finishRewrite(message) {
    const field = typeof message.field === 'string' ? message.field : '';
    const spec = textFields[field];
    if (!spec || message.id !== textRunId[field]) {
      return;
    }
    textBusy.delete(field);
    if (message.ok === true && spec.input && typeof message.text === 'string') {
      spec.input.disabled = false;
      spec.input.value = message.text;
      spec.input.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    syncSpark(field);
    if (typeof message.notice === 'string' && message.notice) {
      showNotice(message.notice, 'error');
    }
  }

  function paintTalkSend() {
    if (!talkSend) {
      return;
    }
    const mode = talkBusy ? 'loader' : 'send';
    talkSend.classList.toggle('is-sending', talkBusy);
    talkSend.setAttribute('aria-busy', talkBusy ? 'true' : 'false');
    talkSend.setAttribute('aria-label', talkBusy ? 'Отправка' : 'Отправить');
    if (talkSend.dataset.icon === mode && talkSend.firstChild) {
      return;
    }
    const icon = svg('0 0 24 24', '18', '18');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', talkBusy ? LOADER_ICON : SEND_ICON);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    talkSend.replaceChildren(icon);
    talkSend.dataset.icon = mode;
  }

  function reportQuote(id) {
    const node = channelNode(id);
    if (!node || !node.classList.contains('report')) {
      return '';
    }
    const quote = node.querySelector('.quote');
    return quote ? quote.textContent.trim() : '';
  }

  function dialogAllowed() {
    if (!(talkFix && talkFix.checked) || replyTargets.length === 0) {
      return false;
    }
    if (search.bags.pending || search.bags.ran) {
      return replyTargets.every((item) => item.tone === 'error' || item.tone === 'idea');
    }
    return replyTargets.every((item) => reportQuote(item.id).length > 0);
  }

  function fillDialog() {
    if (!talkDialogInput) {
      return;
    }
    talkDialogInput.value = replyTargets
      .map((item) => reportQuote(item.id))
      .filter((quote) => quote.length > 0)
      .join('\n\n');
    resizeDialog();
  }

  function appendDialog(id) {
    if (!talkDialogInput) {
      return;
    }
    const quote = reportQuote(id);
    if (!quote) {
      return;
    }
    const current = talkDialogInput.value.replace(/\s+$/, '');
    talkDialogInput.value = current ? current + '\n\n' + quote : quote;
    resizeDialog();
  }

  function parentShowsReleaseFix(id) {
    const node = channelNode(id);
    return !!node && !!node.querySelector('.replies > .talk.is-fix');
  }

  function plainTalkSelected() {
    return replyTargets.some((item) => {
      if (item.tone !== 'talk') {
        return false;
      }
      const node = channelNode(item.id);
      return !node || !node.classList.contains('is-fix');
    });
  }

  function applyReleaseSwitches() {
    if (talkSwitches) {
      talkSwitches.hidden = !canWriteFix;
    }
    if (!canWriteFix && talkFix) {
      talkFix.checked = false;
    }
    if (canWriteFix && !canWriteMessage && talkFix) {
      talkFix.checked = true;
    }
    if (!canWriteFix) {
      closeFixMenu();
      closeFixEdit();
    }
    document.querySelectorAll('.release-flag, .release-publish').forEach((node) => {
      node.hidden = !canWriteFix;
    });
    syncDialogAvailability();
    syncTalk();
  }

  function syncFixAvailability() {
    if (!talkFix) {
      return;
    }
    if (!canWriteFix) {
      talkFix.disabled = true;
      talkFix.checked = false;
      const label = talkFix.closest('label');
      if (label) {
        label.title = '';
      }
      return;
    }
    if (!canWriteMessage) {
      talkFix.disabled = true;
      talkFix.checked = true;
      const label = talkFix.closest('label');
      if (label) {
        label.title = '';
      }
      return;
    }
    const blocked = plainTalkSelected();
    talkFix.disabled = blocked;
    const label = talkFix.closest('label');
    if (label) {
      label.title = blocked ? 'Релизный фикс нельзя включить, пока в ответах есть обычное сообщение' : '';
    }
    if (blocked) {
      talkFix.checked = false;
    }
  }

  function syncDialogAvailability() {
    syncFixAvailability();
    syncPublishAvailability();
    syncFlagAvailability();
    if (!talkDialog) {
      return;
    }
    const allowed = dialogAllowed();
    talkDialog.disabled = !allowed;
    if (!allowed) {
      talkDialog.checked = false;
    }
    const on = talkDialog.checked && !talkDialog.disabled;
    if (talkDialogField) {
      talkDialogField.hidden = !on;
    }
    if (on) {
      resizeDialog();
    }
    syncSpark('talk-dialog');
    syncSpark('talk');
  }

  function syncPublishAvailability() {
    if (!talkPublish) {
      return;
    }
    const allowed = !!(talkFix && talkFix.checked);
    talkPublish.disabled = !allowed;
    if (!allowed) {
      talkPublish.checked = false;
    }
  }

  function syncFlagAvailability() {
    const allowed = !!(talkFix && talkFix.checked);
    if (talkRelease) {
      talkRelease.disabled = !allowed;
      if (!allowed) {
        talkRelease.checked = false;
      }
    }
    if (talkThanks) {
      talkThanks.disabled = !allowed;
      if (!allowed) {
        talkThanks.checked = true;
      }
    }
    syncOsToggles(talkAndroid, talkIos, allowed);
    paintReleaseName();
    paintThanks();
  }

  function paintReleaseName() {
    if (!talkReleaseName) {
      return;
    }
    talkReleaseName.textContent = talkRelease && talkRelease.checked ? 'В обновлении' : 'В работе';
  }

  function resizeField(input, bar, thumb, lines) {
    if (!input || !bar || !thumb) {
      return;
    }
    const line = 18;
    const pad = 12;
    const max = line * lines + pad;
    input.style.height = 'auto';
    const full = input.scrollHeight;
    const over = full > max + 1;
    input.style.height = Math.max(30, over ? max : full) + 'px';
    input.style.overflowY = over ? 'auto' : 'hidden';
    updateOverlay(input, bar, thumb);
  }

  function resizeTalk() {
    resizeField(talkInput, talkBar, talkThumb, 6);
  }

  function resizeDialog() {
    resizeField(talkDialogInput, talkDialogBar, talkDialogThumb, 8);
  }

  function dropRewrite(field) {
    if (!textBusy.has(field)) {
      return;
    }
    textRunId[field] += 1;
    textBusy.delete(field);
    syncSpark(field);
  }

  function clearTalk() {
    dropRewrite('talk');
    dropRewrite('talk-dialog');
    replyTargets = [];
    if (talkInput) {
      talkInput.value = '';
    }
    if (talkDialogInput) {
      talkDialogInput.value = '';
    }
    paintTargets();
    syncDialogAvailability();
    syncTalk();
  }

  function sendTalk() {
    if (talkBusy || !talkInput || !talkInput.value.trim()) {
      return;
    }
    const dialogOn = !!(talkDialog && talkDialog.checked && !talkDialog.disabled);
    const releaseOn = canWriteFix && !!(talkFix && talkFix.checked);
    if (!releaseOn && !canWriteMessage) {
      return;
    }
    if (releaseOn && replyTargets.some((item) => parentShowsReleaseFix(item.id))) {
      showNotice('Одному из сообщений в ответах уже сообщен релизный фикс', 'error');
      return;
    }
    let dialog = null;
    if (dialogOn) {
      const quote = talkDialogInput ? talkDialogInput.value.trim() : '';
      if (!quote) {
        showNotice('Для диалога требуется исходный текст', 'error');
        return;
      }
      if (quote.length > 1024) {
        showNotice('Текст диалога длиннее 1024 символов', 'error');
        return;
      }
      dialog = quote;
    }
    if (releaseOn && osCode(talkAndroid, talkIos) === 0) {
      return;
    }
    talkBusy = true;
    syncTalk();
    vscode.postMessage({
      type: 'send',
      text: talkInput.value,
      targetIds: replyTargets.map((item) => item.id),
      betaFix: releaseOn,
      publish: !!(talkPublish && talkPublish.checked && !talkPublish.disabled),
      release: !!(talkRelease && talkRelease.checked && !talkRelease.disabled),
      thanks: !!(talkThanks && talkThanks.checked && !talkThanks.disabled),
      platform: osCode(talkAndroid, talkIos),
      dialog: dialog,
    });
  }

  function threadLoadNode(id) {
    return loadNode((button) => {
      if (olderReplies.has(id)) {
        return;
      }
      olderReplies.add(id);
      const node = button.closest('.node');
      if (node) {
        node.hidden = true;
      }
      const box = node && node.parentElement;
      if (box) {
        layoutElbows(box);
      }
      updateBar();
      vscode.postMessage({ type: 'loadOlderReplies', id: id });
    });
  }

  function bindTalkThread(row, id) {
    if (row.querySelector('.chevron')) {
      return;
    }
    const fix = row.classList.contains('is-fix') ? row.querySelector('.talk-fix') : null;
    if (fix) {
      const chevron = document.createElement('span');
      chevron.className = 'chevron is-collapsed';
      chevron.append(caretIcon());
      fix.append(chevron);
      chevron.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        toggleThread(row, id);
      });
      row.classList.add('has-thread');
      return;
    }
    const head = row.querySelector('.talk-main > .talk-head');
    if (!head) {
      return;
    }
    const chevron = document.createElement('span');
    chevron.className = 'chevron is-collapsed';
    chevron.append(caretIcon());
    const chat = head.querySelector('.bf-chat');
    if (chat) {
      head.insertBefore(chevron, chat);
    } else {
      head.append(chevron);
    }
    head.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('.bf-chat')) {
        return;
      }
      toggleThread(row, id);
    });
    row.classList.add('has-thread');
  }

  function paintThread(article, message) {
    if (article.classList.contains('talk')) {
      const main = article.querySelector('.talk-main');
      if (!main) {
        return;
      }
      bindTalkThread(article, message.id);
      let follow = main.querySelector(':scope > .follow');
      if (!follow) {
        follow = document.createElement('div');
        follow.className = 'follow';
        main.append(follow);
      }
      follow.classList.add('is-open', 'has-replies');
      if (!article.classList.contains('is-release')) {
        parkChannelText(main, follow);
      }
      article.classList.add('is-open');
      const chevron = article.querySelector('.chevron');
      if (chevron) {
        chevron.classList.remove('is-collapsed');
      }
      let box = follow.querySelector(':scope > .replies');
      if (!box || message.mode !== 'prepend') {
        if (box) {
          box.remove();
        }
        box = document.createElement('div');
        box.className = 'replies';
        follow.append(box);
      }
      fillReplies(box, message);
      return;
    }
    ensureThreadToggle(article, message.id);
    const follow = followOf(article, '');
    follow.classList.add('is-open', 'has-replies');
    article.classList.add('is-open');
    const chevron = article.querySelector('.chevron');
    if (chevron) {
      chevron.classList.remove('is-collapsed');
    }
    let box = follow.querySelector('.replies');
    if (!box || message.mode !== 'prepend') {
      if (box) {
        box.remove();
      }
      box = document.createElement('div');
      box.className = 'replies';
      follow.append(box);
    }
    fillReplies(box, message);
  }

  function ensureThreadToggle(article, id) {
    if (article.querySelector('.chevron')) {
      return;
    }
    const pill = article.querySelector(':scope > .body > .chip-row > .pill');
    if (!pill) {
      return;
    }
    pill.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('.pill-profile, .pill-id, .bf-chat')) {
        return;
      }
      toggleThread(article, id);
    });
    const chevron = document.createElement('span');
    chevron.className = 'chevron';
    chevron.append(caretIcon());
    pill.append(chevron);
  }

  function fillReplies(box, message) {
    box.hidden = false;
    let more = box.querySelector(':scope > .node.is-load');
    if (message.hasMore) {
      if (!more) {
        more = threadLoadNode(message.id);
        box.prepend(more);
      }
      more.hidden = olderReplies.has(message.id);
    } else if (more) {
      more.remove();
    }
    const incoming = takeReplies(message.replies);
    if (message.mode === 'prepend') {
      const seen = new Set(
        Array.from(box.querySelectorAll('.talk')).map((node) => node.dataset.id),
      );
      const fragment = document.createDocumentFragment();
      incoming.forEach((reply) => {
        if (!seen.has(reply.id) && replyShown(reply)) {
          fragment.append(replyElement(reply));
        }
      });
      const anchor = box.querySelector('.talk');
      if (anchor) {
        box.insertBefore(fragment, anchor);
      } else {
        box.append(fragment);
      }
      layoutElbows(box);
      return;
    }
    incoming.forEach((reply) => {
      if (replyShown(reply)) {
        box.append(replyElement(reply));
      }
    });
    layoutElbows(box);
  }

  function formatStamp(iso) {
    if (typeof iso !== 'string' || !iso) {
      return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const pad = (value) => String(value).padStart(2, '0');
    return (
      pad(date.getDate()) +
      '.' +
      pad(date.getMonth() + 1) +
      '.' +
      String(date.getFullYear()).slice(-2) +
      ' ' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }

  function dayKey(iso) {
    if (typeof iso !== 'string' || !iso) {
      return '';
    }
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
      return '';
    }
    const pad = (value) => String(value).padStart(2, '0');
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  function formatDayChip(key) {
    const parts = String(key || '').split('-');
    if (parts.length !== 3) {
      return '';
    }
    const year = parts[0];
    const month = parts[1];
    const day = parts[2];
    if (!year || !month || !day) {
      return '';
    }
    return day + '.' + month + '.' + String(year).slice(-2);
  }

  function dayMarkNode(day) {
    const label = formatDayChip(day);
    const node = document.createElement('div');
    node.className = 'node is-day';
    node.dataset.day = day;
    node.append(elbowNode());
    const chip = document.createElement('div');
    chip.className = 'day-chip';
    chip.textContent = label || day;
    node.append(chip);
    return node;
  }

  function syncDayMarks(box) {
    if (!box) {
      return;
    }
    box.querySelectorAll(':scope > .node.is-day').forEach((node) => node.remove());
    const items = Array.from(box.querySelectorAll(CHANNEL_ITEM)).filter((node) => !node.hidden);
    for (let index = 1; index < items.length; index += 1) {
      const prev = items[index - 1].dataset.day || '';
      const next = items[index].dataset.day || '';
      if (!prev || !next || prev === next) {
        continue;
      }
      box.insertBefore(dayMarkNode(next), items[index]);
    }
    layoutElbows(box);
  }

  function takeChips(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw
      .filter((chip) => {
        if (!chip || typeof chip.id !== 'string' || typeof chip.timestamp !== 'string') {
          return false;
        }
        if (chip.tone === 'talk') {
          return (
            typeof chip.name === 'string' &&
            typeof chip.avatar === 'string' &&
            typeof chip.text === 'string'
          );
        }
        return (
          typeof chip.title === 'string' &&
          typeof chip.screen === 'string' &&
          typeof chip.mail === 'string' &&
          typeof chip.quote === 'string' &&
          (chip.tone === 'error' || chip.tone === 'idea') &&
          typeof chip.threadId === 'string' &&
          typeof chip.replyCount === 'number'
        );
      })
      .map((chip) => {
        const release = takeRelease(chip.release);
        return {
          ...chip,
          recordId: typeof chip.recordId === 'string' ? chip.recordId : '',
          platform: chip.platform === 'android' || chip.platform === 'ios' ? chip.platform : '',
          profileName: typeof chip.profileName === 'string' ? chip.profileName : '',
          profileId: typeof chip.profileId === 'string' ? chip.profileId : '',
          profileUrl: typeof chip.profileUrl === 'string' ? chip.profileUrl : '',
          profileAlias: typeof chip.profileAlias === 'string' ? chip.profileAlias : '',
          duplicate: chip.duplicate === true,
          name: typeof chip.name === 'string' ? chip.name : '',
          avatar: typeof chip.avatar === 'string' ? chip.avatar : '',
          text: typeof chip.text === 'string' ? chip.text : '',
          release,
        };
      });
  }

  function takeRelease(value) {
    if (!value || typeof value !== 'object') {
      return undefined;
    }
    const categories = Array.isArray(value.categories)
      ? value.categories.filter((tone) => tone === 'error' || tone === 'idea' || tone === 'talk')
      : [];
    const reports = Array.isArray(value.reports)
      ? value.reports
          .filter((report) => report && typeof report.reportId === 'string' && report.reportId.trim())
          .map((report) => ({
            reportId: report.reportId.trim(),
            nickname: typeof report.nickname === 'string' ? report.nickname.trim() : '',
          }))
      : [];
    return {
      n: Number.isInteger(value.n) && value.n >= 1 ? value.n : 0,
      ownerName: typeof value.ownerName === 'string' ? value.ownerName : '',
      dialog: typeof value.dialog === 'string' ? value.dialog.trim() : '',
      fixId: Number.isSafeInteger(value.fixId) && value.fixId >= 1 ? value.fixId : 0,
      enabled: flagOf(value.enabled),
      release: flagOf(value.release),
      thanks: flagOf(value.thanks),
      platform: releasePlatform(value.platform),
      categories,
      reports,
      webhook: value.webhook === true,
    };
  }

  function flagOf(value) {
    return value === true ? true : value === false ? false : null;
  }

  function releasePlatform(value) {
    const code = typeof value === 'number' ? value : typeof value === 'string' && /^[123]$/.test(value) ? Number(value) : 0;
    return code === 1 || code === 2 || code === 3 ? code : 3;
  }

  function takeReplies(raw) {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw.filter(
      (reply) =>
        reply &&
        typeof reply.id === 'string' &&
        typeof reply.name === 'string' &&
        typeof reply.avatar === 'string' &&
        typeof reply.text === 'string',
    );
  }

  function keepScroll(mutate) {
    applying = true;
    const previous = list.scrollHeight;
    const top = list.scrollTop;
    mutate();
    list.scrollTop = top + (list.scrollHeight - previous);
    applying = false;
  }

  function tailPx(box) {
    const raw = box && box.style ? box.style.getPropertyValue('--chips-tail').trim() : '';
    if (raw.endsWith('px')) {
      const value = parseFloat(raw);
      if (Number.isFinite(value)) {
        return value;
      }
    }
    return Math.round(window.innerHeight / 2);
  }

  function contentEnd(scroller, box) {
    if (!scroller) {
      return 0;
    }
    return Math.max(0, scroller.scrollHeight - scroller.clientHeight - tailPx(box));
  }

  function followingLive(scroller, box) {
    if (!scroller) {
      return false;
    }
    return scroller.scrollTop >= contentEnd(scroller, box) - 48;
  }

  function pinLiveEnd(scroller, box) {
    if (!scroller) {
      return;
    }
    applying = true;
    scroller.scrollTop = contentEnd(scroller, box);
    applying = false;
  }

  function scrollToBottom() {
    pinLiveEnd(list, chips);
    anchored = true;
  }

  function showChips(message) {
    if ((search.bags.ran || search.bags.pending) && message.search !== true) {
      return;
    }
    bagsBody = 'list';
    banner.hidden = true;
    hasMore = message.hasMore === true;
    loading = false;
    const incoming = takeChips(message.chips);
    let arrived = [];
    if (message.mode === 'prepend' || message.mode === 'append' || message.mode === 'arrive') {
      const atStart = message.mode === 'prepend' || (message.mode === 'arrive' && sortOldest.bags);
      const follow = !atStart && (message.mode === 'arrive' || followingLive(list, chips));
      const paintIncoming = () => {
        clearSkeletons();
        const seen = new Set(
          Array.from(chips.querySelectorAll(CHANNEL_ITEM)).map((node) => node.dataset.id),
        );
        const fragment = document.createDocumentFragment();
        const added = [];
        incoming.forEach((chip) => {
          if (!seen.has(chip.id)) {
            fragment.appendChild(channelItem(chip));
            added.push(chip.id);
          }
        });
        arrived = added;
        if (atStart) {
          const anchor = chips.querySelector(CHANNEL_ITEM);
          if (anchor) {
            chips.insertBefore(fragment, anchor);
          } else {
            chips.append(fragment);
          }
        } else {
          chips.append(fragment);
        }
        ensureChannelLoad();
        if (message.search === true) {
          revealSearchHits(chips);
        } else {
          applyToneFilter();
        }
      };
      if (message.mode === 'prepend') {
        keepScroll(paintIncoming);
      } else {
        applying = true;
        paintIncoming();
        applying = false;
      }
      if (follow) {
        scrollToBottom();
      } else if (message.mode === 'arrive' && atStart) {
        incoming.forEach((chip) => {
          const node = channelNode(chip.id);
          if (node) {
            node.scrollIntoView({ block: 'nearest' });
          }
        });
      }
    } else {
      anchored = false;
      opening.clear();
      revealOnArrival.clear();
      olderReplies.clear();
      userClosed.clear();
      chips.replaceChildren();
      arrived = incoming.map((chip) => chip.id);
      const fragment = document.createDocumentFragment();
      incoming.forEach((chip) => fragment.appendChild(channelItem(chip)));
      chips.append(fragment);
      ensureChannelLoad();
      if (message.search === true) {
        revealSearchHits(chips);
      } else {
        applyToneFilter();
      }
      requestAnimationFrame(() => {
        scrollToBottom();
        updateBar();
      });
    }
    applyLocks();
    hideStage();
    paintChrome();
    updateBar();
    loadArrivingThreads(arrived);
    syncCollapse();
    pruneTargets();
    if (pendingFlash) {
      const id = pendingFlash;
      pendingFlash = '';
      flashChip(id);
    }
  }

  function showThread(message) {
    loadedThreads.add(message.id);
    opening.delete(message.id);
    olderReplies.delete(message.id);
    const article = channelNode(message.id);
    const asked =
      revealOnArrival.has(message.id) ||
      message.reveal === true ||
      message.force === true ||
      message.mode === 'prepend';
    revealOnArrival.delete(message.id);
    if (!article || article.classList.contains('is-locked')) {
      syncCollapse();
      return;
    }
    if (!message.force && userClosed.has(message.id)) {
      syncCollapse();
      return;
    }
    if (!asked) {
      syncCollapse();
      return;
    }
    userClosed.delete(message.id);
    if (message.mode === 'prepend') {
      keepScroll(() => paintThread(article, message));
    } else {
      paintThread(article, message);
    }
    updateBar();
    syncCollapse();
  }

  function cssEscape(value) {
    if (window.CSS && typeof window.CSS.escape === 'function') {
      return window.CSS.escape(value);
    }
    return value.replace(/[^a-zA-Z0-9_-]/g, '\\$&');
  }

  function showBanner(text) {
    loading = false;
    if (!search.bags.pending) {
      clearSkeletons();
    }
    if (!sessionOn) {
      showStatus(text, false);
      return;
    }
    ensureChannelLoad();
    layoutElbows(chips);
    banner.hidden = !text;
    banner.textContent = text || '';
    updateBar();
  }

  function syncTail() {
    const tail = Math.round(window.innerHeight / 2) + 'px';
    if (chips.style.getPropertyValue('--chips-tail') === tail) {
      return;
    }
    const stick = anchored;
    chips.style.setProperty('--chips-tail', tail);
    if (stick) {
      scrollToBottom();
    }
  }

  function updateBar() {
    syncTail();
    const overflow = list.scrollHeight - list.clientHeight;
    if (overflow <= 1) {
      bar.hidden = true;
      return;
    }
    bar.hidden = false;
    const paint = () => {
      const track = bar.clientHeight;
      if (track === 0) {
        return;
      }
      const thumbHeight = Math.max(16, (list.clientHeight / list.scrollHeight) * track);
      const maxTop = Math.max(0, track - thumbHeight);
      const top = (list.scrollTop / overflow) * maxTop;
      thumb.style.height = thumbHeight + 'px';
      thumb.style.transform = 'translateY(' + top + 'px)';
    };
    if (bar.clientHeight === 0) {
      requestAnimationFrame(paint);
      return;
    }
    paint();
  }

  function lockIcon(closed) {
    const element = svg('0 0 18 18', '14', '14');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', closed ? LOCK_CLOSED : LOCK_OPEN);
    path.setAttribute('fill', 'currentColor');
    element.append(path);
    return element;
  }

  function lockButton(id) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'history-btn lock-btn';
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      vscode.postMessage({ type: 'toggleLock', id: id });
    });
    return button;
  }

  function applyLocks() {
    chips.querySelectorAll(':scope > .report').forEach((article) => {
      const id = article.dataset.id;
      const locked = !!(id && locks.has(id));
      article.classList.toggle('is-locked', locked);
      const button = article.querySelector('.lock-btn');
      if (!button) {
        return;
      }
      button.setAttribute('aria-pressed', locked ? 'true' : 'false');
      button.title = locked ? 'Снять замок' : 'Замок';
      button.setAttribute('aria-label', button.title);
      button.replaceChildren(lockIcon(locked));
    });
  }

  function syncCollapse() {
    const articles = threadArticles();
    const anyOpen = articles.some((article) => threadWantsOpen(article));
    collapseButton.classList.toggle('is-expanded', !anyOpen);
    collapseButton.title = anyOpen ? 'Свернуть все группы' : 'Развернуть загруженные группы';
    collapseButton.setAttribute('aria-label', collapseButton.title);
  }

  function applyFonts(fonts) {
    if (!fonts) {
      return;
    }
    document.documentElement.style.setProperty('--bf-page', String(fonts.fontPage));
    document.documentElement.style.setProperty('--bf-chip', String(fonts.fontChip));
    document.documentElement.style.setProperty('--bf-quote', String(fonts.fontQuote));
    document.documentElement.style.setProperty('--bf-scale', String(fonts.fontScale));
    fontGrow.disabled = typeof fonts.fontQuote === 'number' && fonts.fontQuote >= 1.999;
    fontShrink.disabled = typeof fonts.fontQuote === 'number' && fonts.fontQuote <= 0.601;
  }

  function updateOverlay(scroll, overlay, overlayThumb) {
    const overflow = scroll.scrollHeight - scroll.clientHeight;
    if (overflow <= 1) {
      overlay.hidden = true;
      return;
    }
    overlay.hidden = false;
    const track = overlay.clientHeight;
    if (track === 0) {
      return;
    }
    const thumbHeight = Math.max(16, (scroll.clientHeight / scroll.scrollHeight) * track);
    const maxTop = Math.max(0, track - thumbHeight);
    const top = (scroll.scrollTop / overflow) * maxTop;
    overlayThumb.style.height = thumbHeight + 'px';
    overlayThumb.style.transform = 'translateY(' + top + 'px)';
  }

  function closeMenus() {
    pendingProfile = null;
    profileMenu.hidden = true;
    projectMenu.hidden = true;
    profileButton.setAttribute('aria-expanded', 'false');
    projectButton.setAttribute('aria-expanded', 'false');
    renderProfiles();
  }

  function renderProfiles() {
    profileList.replaceChildren();
    admins.forEach((admin) => {
      const active = admin.idProfile === activeProfileId;
      const row = document.createElement(active ? 'div' : 'button');
      row.className = active ? 'bf-profile-row is-active' : 'bf-row';
      if (!active) {
        row.type = 'button';
        row.textContent = admin.nickname || 'Профиль ' + admin.idProfile;
      }
      const name = active ? document.createElement('button') : row;
      if (active) {
        name.type = 'button';
        name.className = 'bf-profile-name';
        name.textContent = admin.nickname || 'Профиль ' + admin.idProfile;
        row.append(name);
      }
      name.addEventListener('click', (event) => {
        event.stopPropagation();
        if (admin.idProfile === activeProfileId) {
          closeMenus();
          return;
        }
        pendingProfile = admin.idProfile;
        renderProfiles();
        const input = profileList.querySelector('.bf-key-input');
        if (input) {
          input.focus();
        }
      });
      if (active) {
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'bf-project-edit';
        edit.title = 'Редактировать профиль';
        edit.setAttribute('aria-label', 'Редактировать профиль');
        edit.textContent = '✎';
        edit.addEventListener('click', (event) => {
          event.stopPropagation();
          closeMenus();
          vscode.postMessage({ type: 'editProfile' });
        });
        row.append(edit);
        const logout = document.createElement('button');
        logout.type = 'button';
        logout.className = 'bf-profile-logout';
        logout.title = 'Выйти';
        logout.setAttribute('aria-label', 'Выйти');
        logout.append(logoutIcon());
        logout.addEventListener('click', (event) => {
          event.stopPropagation();
          closeMenus();
          vscode.postMessage({ type: 'logout' });
        });
        row.append(logout);
      }
      profileList.append(row);
      if (pendingProfile === admin.idProfile) {
        profileList.append(keyBox(admin));
      }
    });
    updateOverlay(profileList, profileBar, profileThumb);
  }

  function logoutIcon() {
    const icon = svg('0 0 24 24', '16', '16');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute(
      'd',
      'M4 15H6V20H18V4H6V9H4V3C4 2.44772 4.44772 2 5 2H19C19.5523 2 20 2.44772 20 3V21C20 21.5523 19.5523 22 19 22H5C4.44772 22 4 21.5523 4 21V15ZM10 11V8L15 12L10 16V13H2V11H10Z',
    );
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    return icon;
  }

  function keyBox(admin) {
    const box = document.createElement('div');
    box.className = 'bf-key';
    const input = document.createElement('input');
    input.className = 'bf-key-input';
    input.type = 'password';
    input.spellcheck = false;
    input.autocomplete = 'off';
    input.placeholder = 'Пароль';
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        pendingProfile = null;
        renderProfiles();
        return;
      }
      if (event.key !== 'Enter' || input.disabled) {
        return;
      }
      const password = input.value.trim();
      if (!password) {
        showKeyError('Неверный пароль');
        return;
      }
      if (password.length < 3) {
        showKeyError(SHORT_PASSWORD);
        return;
      }
      input.disabled = true;
      vscode.postMessage({ type: 'submitProfilePassword', idProfile: admin.idProfile, password: password });
    });
    input.addEventListener('click', (event) => event.stopPropagation());
    const error = document.createElement('p');
    error.className = 'error bf-key-error';
    error.hidden = true;
    box.append(input, error);
    return box;
  }

  function showKeyError(text) {
    const input = profileList.querySelector('.bf-key-input');
    const error = profileList.querySelector('.bf-key-error');
    if (input) {
      input.disabled = false;
    }
    if (error) {
      error.hidden = !text;
      error.textContent = text || '';
    }
  }

  function renderProjects() {
    projectList.replaceChildren();
    projects.forEach((project) => {
      const row = document.createElement('div');
      row.className = 'bf-project-row' + (project.id === activeProjectId ? ' is-active' : '');
      const name = document.createElement('button');
      name.type = 'button';
      name.className = 'bf-project-name';
      name.textContent = project.title || 'Проект ' + project.id;
      name.addEventListener('click', (event) => {
        event.stopPropagation();
        closeMenus();
        if (project.id !== activeProjectId) {
          vscode.postMessage({ type: 'selectProject', id: project.id });
        }
      });
      row.append(name);
      if (canManageProjectIds.has(project.id)) {
        const edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'bf-project-edit';
        edit.title = 'Редактировать проект';
        edit.setAttribute('aria-label', 'Редактировать проект');
        edit.textContent = '✎';
        edit.addEventListener('click', (event) => {
          event.stopPropagation();
          closeMenus();
          vscode.postMessage({ type: 'editProject', id: project.id });
        });
        row.append(edit);
      }
      projectList.append(row);
    });
    updateOverlay(projectList, projectBar, projectThumb);
  }

  function closeProjectEdit() {
    projectEditBusy = false;
    document.getElementById('project-edit-backdrop')?.remove();
  }

  function showProjectEditError(text, fields) {
    const panel = document.getElementById('project-edit-panel');
    if (!(panel instanceof HTMLElement)) {
      return;
    }
    projectEditBusy = false;
    panel.classList.remove('is-busy');
    const save = panel.querySelector('.bf-project-save');
    if (save instanceof HTMLButtonElement) {
      save.querySelector('.spinner')?.remove();
      save.disabled = false;
    }
    const error = panel.querySelector('.bf-project-error');
    if (error instanceof HTMLElement) {
      error.hidden = !text;
      error.textContent = text || '';
    }
    const marked = new Set(
      (Array.isArray(fields) ? fields : []).filter((name) => typeof name === 'string'),
    );
    panel.querySelectorAll('.bf-project-field input').forEach((input) => {
      if (input instanceof HTMLInputElement) {
        markProjectField(input, marked.has(input.dataset.field || ''));
      }
    });
  }

  function markProjectField(input, invalid) {
    const label = input.closest('.bf-project-field');
    if (label instanceof HTMLElement) {
      label.classList.toggle('has-error', invalid);
    }
  }

  function openProjectEdit(message) {
    if (projectEditBusy || profileEditBusy || rightsEditBusy) {
      return;
    }
    closeProfileEdit();
    closeProjectEdit();
    closeProjectRights();
    const creating = message.creating === true;
    const id = typeof message.id === 'number' ? message.id : 0;
    if (!creating && !id) {
      return;
    }
    const backdrop = document.createElement('div');
    backdrop.id = 'project-edit-backdrop';
    backdrop.className = 'bf-project-backdrop';
    const panel = document.createElement('form');
    panel.id = 'project-edit-panel';
    panel.className = 'bf-project-panel';
    const heading = document.createElement('h2');
    heading.textContent = 'Проект';
    panel.append(heading);

    function field(labelText, value, password, fieldName) {
      const label = document.createElement('label');
      label.className = 'bf-project-field';
      label.append(document.createTextNode(labelText));
      const input = document.createElement('input');
      input.type = password ? 'password' : 'text';
      input.spellcheck = false;
      input.autocomplete = password ? 'new-password' : 'off';
      input.dataset.field = fieldName;
      input.value = typeof value === 'string' ? value : '';
      label.append(input);
      panel.append(label);
      input.addEventListener('input', () => markProjectField(input, false));
      return input;
    }

    const nameInput = field('Название проекта', message.title, false, 'title');
    const bugsInput = field('ID канала Баги', message.idChannel, false, 'bugs');
    const fixInput = field('ID канала Релизный фикс', message.idChannelFix, false, 'fix');
    bugsInput.inputMode = 'numeric';
    fixInput.inputMode = 'numeric';
    const tokenInput = field('Токен бота', message.token, true, 'token');

    const error = document.createElement('p');
    error.className = 'error bf-project-error';
    error.hidden = true;
    panel.append(error);

    if (!creating && message.canEditRights === true) {
      const rights = document.createElement('button');
      rights.type = 'button';
      rights.className = 'bf-rights-open';
      rights.textContent = 'Права пользователей';
      rights.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        if (projectEditBusy) {
          return;
        }
        openProjectRights(id);
      });
      panel.append(rights);
    }

    const testEnv = document.createElement('label');
    testEnv.className = 'bf-project-field bf-project-switch';
    const testCaption = document.createElement('span');
    testCaption.textContent = 'TestEnv project';
    const testInput = document.createElement('input');
    testInput.type = 'checkbox';
    testInput.dataset.field = 'testEnv';
    testInput.checked = message.testEnv === true;
    testInput.disabled = message.testEnvLocked === true;
    testEnv.append(testCaption, testInput);
    panel.append(testEnv);

    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'bf-project-save';
    save.textContent = creating ? 'Создать' : 'Сохранить';
    panel.append(save);

    function fail(input, text) {
      markProjectField(input, true);
      error.hidden = false;
      error.textContent = text;
      input.focus();
    }

    panel.addEventListener('submit', (event) => {
      event.preventDefault();
      if (projectEditBusy) {
        return;
      }
      error.hidden = true;
      error.textContent = '';
      [nameInput, bugsInput, fixInput, tokenInput].forEach((input) => markProjectField(input, false));
      const name = nameInput.value.trim();
      const bugs = bugsInput.value.trim();
      const fix = fixInput.value.trim();
      const token = tokenInput.value.trim();
      if (!name) {
        fail(nameInput, 'Введите название');
        return;
      }
      if (!/^\d{5,}$/.test(bugs)) {
        fail(bugsInput, 'Нужен id канала Discord.');
        return;
      }
      if (!/^\d{5,}$/.test(fix)) {
        fail(fixInput, 'Нужен id канала Discord.');
        return;
      }
      if (bugs === fix) {
        fail(fixInput, 'Нужны два разных канала.');
        return;
      }
      if (!token || /[\r\n]/.test(token)) {
        fail(tokenInput, 'Введите токен бота');
        return;
      }
      projectEditBusy = true;
      panel.classList.add('is-busy');
      save.disabled = true;
      const spinner = document.createElement('span');
      spinner.className = 'spinner';
      spinner.setAttribute('aria-hidden', 'true');
      save.prepend(spinner);
      vscode.postMessage(
        creating
          ? {
              type: 'createProject',
              title: name,
              idChannel: bugs,
              idChannelFix: fix,
              token: token,
              testEnv: testInput.checked,
            }
          : {
              type: 'saveProject',
              id: id,
              title: name,
              idChannel: bugs,
              idChannelFix: fix,
              token: token,
            },
      );
    });

    let pressed = false;
    backdrop.addEventListener('mousedown', (event) => {
      pressed = event.target === backdrop;
    });
    backdrop.addEventListener('click', (event) => {
      if (projectEditBusy) {
        pressed = false;
        return;
      }
      if (pressed && event.target === backdrop) {
        closeProjectEdit();
      }
      pressed = false;
    });
    backdrop.append(panel);
    document.body.append(backdrop);
    nameInput.focus();
    nameInput.select();
  }

  const RIGHT_FAMILIES = ['manage_project', 'read_project', 'write_message', 'write_fix'];

  function closeProjectRights() {
    rightsEditBusy = false;
    rightsState = null;
    document.getElementById('project-rights-backdrop')?.remove();
  }

  function emptyRights() {
    const record = {};
    RIGHT_FAMILIES.forEach((family) => {
      record[family] = { on: false, level: 1 };
    });
    return record;
  }

  function rightsRecord(list, selfId, idProfile) {
    const record = emptyRights();
    if (Array.isArray(list)) {
      list.forEach((right) => {
        if (!right || typeof right.family !== 'string') {
          return;
        }
        const family = right.family.trim().toLowerCase();
        const level = right.level;
        if (!RIGHT_FAMILIES.includes(family) || (level !== 1 && level !== 2 && level !== 3)) {
          return;
        }
        record[family] = { on: true, level: level };
      });
    }
    if (idProfile === selfId) {
      record.manage_project.on = true;
    }
    return record;
  }

  function sortRightsProfiles(profiles) {
    return profiles.slice().sort((a, b) => {
      const aOn = a.rights.manage_project.on;
      const bOn = b.rights.manage_project.on;
      if (aOn !== bOn) {
        return aOn ? -1 : 1;
      }
      if (aOn && a.rights.manage_project.level !== b.rights.manage_project.level) {
        return a.rights.manage_project.level - b.rights.manage_project.level;
      }
      return a.idProfile - b.idProfile;
    });
  }

  function rightsPayload() {
    if (!rightsState) {
      return [];
    }
    return rightsState.profiles
      .filter(
        (profile) =>
          profile.listed !== false || RIGHT_FAMILIES.some((family) => profile.rights[family].on),
      )
      .map((profile) => ({
        id_profile: profile.idProfile,
        rights: RIGHT_FAMILIES.filter((family) => profile.rights[family].on).map((family) => ({
          family: family,
          level: profile.rights[family].level,
        })),
      }));
  }

  function renderRights() {
    const panel = document.getElementById('project-rights-panel');
    const list = panel instanceof HTMLElement ? panel.querySelector('.bf-rights-list') : null;
    const detail = panel instanceof HTMLElement ? panel.querySelector('.bf-rights-detail') : null;
    const bar = panel instanceof HTMLElement ? panel.querySelector('.bf-rights-list-wrap .bf-overlay') : null;
    const thumb = panel instanceof HTMLElement ? panel.querySelector('.bf-rights-list-wrap .bf-overlay-thumb') : null;
    if (!(list instanceof HTMLElement) || !(detail instanceof HTMLElement) || !rightsState) {
      return;
    }
    list.replaceChildren();
    rightsState.profiles.forEach((profile) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'bf-rights-row' + (profile.idProfile === rightsState.selected ? ' is-active' : '');
      button.textContent = profile.nickname || 'Профиль ' + profile.idProfile;
      button.addEventListener('click', () => {
        if (!rightsState || rightsEditBusy) {
          return;
        }
        rightsState.selected = profile.idProfile;
        renderRights();
      });
      list.append(button);
    });
    detail.replaceChildren();
    const profile = rightsState.profiles.find((item) => item.idProfile === rightsState.selected);
    if (profile) {
      RIGHT_FAMILIES.forEach((family) => {
        const right = profile.rights[family];
        const locked = profile.idProfile === rightsState.selfId && family === 'manage_project';
        const row = document.createElement('div');
        row.className = 'bf-rights-line';
        const box = document.createElement('input');
        box.type = 'checkbox';
        box.checked = locked ? true : right.on;
        box.disabled = locked;
        const name = document.createElement('span');
        name.className = 'bf-rights-name';
        name.textContent = family;
        const select = document.createElement('select');
        [1, 2, 3].forEach((level) => {
          const option = document.createElement('option');
          option.value = String(level);
          option.textContent = String(level);
          select.append(option);
        });
        select.value = String(right.level);
        select.disabled = locked || !box.checked;
        box.addEventListener('change', () => {
          if (locked || !rightsState) {
            box.checked = true;
            return;
          }
          right.on = box.checked;
          if (right.on) {
            right.level = 1;
            select.value = '1';
          }
          select.disabled = !right.on;
        });
        select.addEventListener('change', () => {
          const level = Number(select.value);
          if (level === 1 || level === 2 || level === 3) {
            right.level = level;
          }
        });
        row.append(box, name, select);
        detail.append(row);
      });
    }
    if (bar instanceof HTMLElement && thumb instanceof HTMLElement) {
      updateOverlay(list, bar, thumb);
      requestAnimationFrame(() => updateOverlay(list, bar, thumb));
    }
  }

  function showProjectRightsError(text) {
    const panel = document.getElementById('project-rights-panel');
    if (!(panel instanceof HTMLElement)) {
      return;
    }
    rightsEditBusy = false;
    panel.classList.remove('is-busy');
    const loading = panel.querySelector('.bf-rights-loading');
    if (loading instanceof HTMLElement && (!rightsState || !rightsState.ready)) {
      loading.hidden = true;
    }
    const save = panel.querySelector('.bf-project-save');
    if (save instanceof HTMLButtonElement) {
      save.disabled = !rightsState || !rightsState.ready;
    }
    const error = panel.querySelector('.bf-project-error');
    if (error instanceof HTMLElement) {
      error.hidden = !text;
      error.textContent = text || '';
    }
  }

  function showProjectRights(message) {
    const panel = document.getElementById('project-rights-panel');
    if (!(panel instanceof HTMLElement) || !rightsState || rightsState.id !== message.id) {
      return;
    }
    const selfId = typeof message.selfId === 'number' ? message.selfId : 0;
    const profiles = Array.isArray(message.profiles)
      ? message.profiles
          .filter((item) => item && typeof item.idProfile === 'number')
          .map((item) => ({
            idProfile: item.idProfile,
            nickname: typeof item.nickname === 'string' ? item.nickname : '',
            listed: item.listed !== false,
            rights: rightsRecord(item.rights, selfId, item.idProfile),
          }))
      : [];
    const sorted = sortRightsProfiles(profiles);
    rightsState.selfId = selfId;
    rightsState.profiles = sorted;
    rightsState.selected = sorted.length ? sorted[0].idProfile : null;
    rightsState.ready = true;
    const loading = panel.querySelector('.bf-rights-loading');
    const body = panel.querySelector('.bf-rights-body');
    if (loading instanceof HTMLElement) {
      loading.hidden = true;
    }
    if (body instanceof HTMLElement) {
      body.hidden = false;
    }
    const save = panel.querySelector('.bf-project-save');
    if (save instanceof HTMLButtonElement) {
      save.disabled = sorted.length === 0;
    }
    renderRights();
  }

  function openProjectRights(id) {
    if (rightsEditBusy || profileEditBusy || !id) {
      return;
    }
    closeProjectEdit();
    closeProfileEdit();
    closeProjectRights();
    rightsState = { id: id, selfId: null, profiles: [], selected: null, ready: false };
    const backdrop = document.createElement('div');
    backdrop.id = 'project-rights-backdrop';
    backdrop.className = 'bf-project-backdrop';
    const panel = document.createElement('form');
    panel.id = 'project-rights-panel';
    panel.className = 'bf-project-panel bf-rights-panel';
    const heading = document.createElement('h2');
    heading.textContent = 'Права пользователей';
    const loading = document.createElement('div');
    loading.className = 'bf-rights-loading';
    const spin = document.createElement('span');
    spin.className = 'spinner';
    spin.setAttribute('role', 'status');
    spin.setAttribute('aria-label', 'Загрузка');
    loading.append(spin);
    const body = document.createElement('div');
    body.className = 'bf-rights-body';
    body.hidden = true;
    const wrap = document.createElement('div');
    wrap.className = 'bf-rights-list-wrap';
    const list = document.createElement('div');
    list.className = 'bf-rights-list';
    const bar = document.createElement('div');
    bar.className = 'bf-overlay';
    bar.hidden = true;
    const thumb = document.createElement('div');
    thumb.className = 'bf-overlay-thumb';
    bar.append(thumb);
    list.addEventListener('scroll', () => updateOverlay(list, bar, thumb));
    wrap.append(list, bar);
    const detail = document.createElement('div');
    detail.className = 'bf-rights-detail';
    body.append(wrap, detail);
    const error = document.createElement('p');
    error.className = 'error bf-project-error';
    error.hidden = true;
    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'bf-project-save';
    save.textContent = 'Сохранить';
    save.disabled = true;
    panel.append(heading, loading, body, error, save);
    panel.addEventListener('submit', (event) => {
      event.preventDefault();
      if (rightsEditBusy || !rightsState || !rightsState.ready) {
        return;
      }
      error.hidden = true;
      error.textContent = '';
      rightsEditBusy = true;
      panel.classList.add('is-busy');
      save.disabled = true;
      vscode.postMessage({
        type: 'saveProjectRights',
        id: rightsState.id,
        profiles: rightsPayload(),
      });
    });
    let pressed = false;
    backdrop.addEventListener('mousedown', (event) => {
      pressed = event.target === backdrop;
    });
    backdrop.addEventListener('click', (event) => {
      if (rightsEditBusy) {
        pressed = false;
        return;
      }
      if (pressed && event.target === backdrop) {
        closeProjectRights();
      }
      pressed = false;
    });
    backdrop.append(panel);
    document.body.append(backdrop);
    vscode.postMessage({ type: 'loadProjectRights', id: id });
  }

  function closeProfileEdit() {
    profileEditBusy = false;
    document.getElementById('profile-edit-backdrop')?.remove();
  }

  function showProfileEditError(text) {
    const panel = document.getElementById('profile-edit-panel');
    if (!(panel instanceof HTMLElement)) {
      return;
    }
    profileEditBusy = false;
    panel.classList.remove('is-busy');
    const save = panel.querySelector('.bf-project-save');
    if (save instanceof HTMLButtonElement) {
      save.disabled = false;
    }
    const error = panel.querySelector('.bf-project-error');
    if (error instanceof HTMLElement) {
      error.hidden = !text;
      error.textContent = text || '';
    }
  }

  function openProfileEdit(message) {
    if (profileEditBusy || projectEditBusy || rightsEditBusy) {
      return;
    }
    closeProjectEdit();
    closeProfileEdit();
    closeProjectRights();
    const backdrop = document.createElement('div');
    backdrop.id = 'profile-edit-backdrop';
    backdrop.className = 'bf-project-backdrop';
    const panel = document.createElement('form');
    panel.id = 'profile-edit-panel';
    panel.className = 'bf-project-panel';
    const heading = document.createElement('h2');
    heading.textContent = 'Профиль';
    panel.append(heading);

    function field(labelText, value) {
      const label = document.createElement('label');
      label.className = 'bf-project-field';
      label.append(document.createTextNode(labelText));
      const input = document.createElement('input');
      input.type = 'text';
      input.spellcheck = false;
      input.autocomplete = 'off';
      input.value = typeof value === 'string' ? value : '';
      label.append(input);
      panel.append(label);
      input.addEventListener('input', () => markProjectField(input, false));
      return input;
    }

    const nameInput = field('Имя профиля', message.nickname);
    const discordInput = field('Discord id', message.discordId);
    discordInput.inputMode = 'numeric';

    const error = document.createElement('p');
    error.className = 'error bf-project-error';
    error.hidden = true;
    panel.append(error);

    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'bf-project-save';
    save.textContent = 'Сохранить';
    panel.append(save);

    function fail(input, text) {
      markProjectField(input, true);
      error.hidden = false;
      error.textContent = text;
      input.focus();
    }

    panel.addEventListener('submit', (event) => {
      event.preventDefault();
      if (profileEditBusy) {
        return;
      }
      error.hidden = true;
      error.textContent = '';
      [nameInput, discordInput].forEach((input) => markProjectField(input, false));
      const name = nameInput.value.trim();
      const discord = discordInput.value.trim();
      if (!name) {
        fail(nameInput, 'Введите имя профиля');
        return;
      }
      if (!/^\d{5,}$/.test(discord)) {
        fail(discordInput, 'Discord id — не короче 5 цифр');
        return;
      }
      profileEditBusy = true;
      panel.classList.add('is-busy');
      save.disabled = true;
      vscode.postMessage({ type: 'saveProfile', nickname: name, discordId: discord });
    });

    let pressed = false;
    backdrop.addEventListener('mousedown', (event) => {
      pressed = event.target === backdrop;
    });
    backdrop.addEventListener('click', (event) => {
      if (profileEditBusy) {
        pressed = false;
        return;
      }
      if (pressed && event.target === backdrop) {
        closeProfileEdit();
      }
      pressed = false;
    });
    backdrop.append(panel);
    document.body.append(backdrop);
    nameInput.focus();
    nameInput.select();
  }

  function showShell(message) {
    sessionOn = true;
    admins = Array.isArray(message.admins) ? message.admins : [];
    projects = Array.isArray(message.projects) ? message.projects : [];
    canManageProjectIds = new Set(
      (Array.isArray(message.canManageProjectIds) ? message.canManageProjectIds : []).filter(
        (id) => typeof id === 'number',
      ),
    );
    canWriteMessage = message.canWriteMessage === true;
    if (projectCreate instanceof HTMLButtonElement) {
      const both = message.slotProd === true && message.slotTest === true;
      const neither = message.slotProd !== true && message.slotTest !== true;
      projectCreate.hidden = both;
      projectCreate.disabled = both || (!neither && message.canCreateProject !== true);
    }
    canWriteFix = message.canWriteFix === true;
    const nextProjectId = typeof message.activeProjectId === 'number' ? message.activeProjectId : null;
    if (nextProjectId !== activeProjectId) {
      closeSyncPanels();
    }
    if (pageSync) {
      pageSync.disabled = !canWriteFix || syncBusy;
    }
    activeProfileId = typeof message.activeProfileId === 'number' ? message.activeProfileId : null;
    activeProjectId = nextProjectId;
    pendingProfile = null;
    locks.clear();
    if (Array.isArray(message.locks)) {
      message.locks.forEach((id) => {
        if (typeof id === 'string' && id) {
          locks.add(id);
        }
      });
    }
    loadedThreads.clear();
    if (Array.isArray(message.loadedThreadIds)) {
      message.loadedThreadIds.forEach((id) => {
        if (typeof id === 'string' && id) {
          loadedThreads.add(id);
        }
      });
    }
    sortOldest.bags = message.sortOldestBags === true;
    sortOldest.fixes = message.sortOldestFixes === true;
    const nextErrors = message.showErrors !== false;
    const nextIdeas = message.showIdeas !== false;
    const nextMessages = message.showMessages !== false;
    const nextAndroid = message.showAndroid !== false;
    const nextIos = message.showIos !== false;
    const nextWithoutTask = message.onlyWithoutTask === true;
    const nextWithoutFix = message.onlyWithoutFix === true;
    const appliedChanged =
      nextErrors !== showErrors ||
      nextIdeas !== showIdeas ||
      nextMessages !== showMessages ||
      nextAndroid !== showAndroid ||
      nextIos !== showIos ||
      nextWithoutTask !== onlyWithoutTask ||
      nextWithoutFix !== onlyWithoutFix;
    const draftClean =
      draftErrors === showErrors &&
      draftIdeas === showIdeas &&
      draftMessages === showMessages &&
      draftAndroid === showAndroid &&
      draftIos === showIos &&
      draftWithoutTask === onlyWithoutTask &&
      draftWithoutFix === onlyWithoutFix;
    showErrors = nextErrors;
    showIdeas = nextIdeas;
    showMessages = nextMessages;
    showAndroid = nextAndroid;
    showIos = nextIos;
    onlyWithoutTask = nextWithoutTask;
    onlyWithoutFix = nextWithoutFix;
    if (appliedChanged || draftClean) {
      draftErrors = showErrors;
      draftIdeas = showIdeas;
      draftMessages = showMessages;
      draftAndroid = showAndroid;
      draftIos = showIos;
      draftWithoutTask = onlyWithoutTask;
      draftWithoutFix = onlyWithoutFix;
    }
    applyFonts(message.fonts);
    applyPageSizes(message);
    bagsShowThread = message.bagsShowThread === true;
    paintBagsShowThread();
    renderProfiles();
    renderProjects();
    applyLocks();
    closeMenus();
    paintChrome();
    applyReleaseSwitches();
    applyReleaseFilter();
    syncCollapse();
  }

  function submitAuth() {
    if (loginButton.disabled) {
      return;
    }
    const key = keyInput.value.trim();
    const password = passwordInput.value.trim();
    if (!key || !password) {
      showAuth('Введите ключ и пароль', false);
      return;
    }
    if (password.length < 3) {
      showAuth(SHORT_PASSWORD, false);
      return;
    }
    if (authMode === 'create') {
      const nickname = nicknameInput.value.trim();
      if (!nickname) {
        showAuth('Введите имя профиля', false);
        return;
      }
      const discord = discordInput.value.trim();
      if (!/^\d{5,}$/.test(discord)) {
        showAuth('Discord id — не короче 5 цифр', false);
        return;
      }
      const code = codeInput.value.trim();
      if (!code) {
        showAuth('Введите проверочный код', false);
        return;
      }
      showAuth('', true);
      vscode.postMessage({
        type: 'create',
        nickname: nicknameInput.value,
        key: keyInput.value,
        password: passwordInput.value,
        discord: discordInput.value,
        code: codeInput.value,
      });
      return;
    }
    showAuth('', true);
    vscode.postMessage({ type: 'login', key: keyInput.value, password: passwordInput.value });
  }

  tabLogin.addEventListener('click', () => {
    if (tabLogin.disabled || authMode === 'login') {
      return;
    }
    setAuthMode('login');
  });

  tabCreate.addEventListener('click', () => {
    if (tabCreate.disabled || authMode === 'create') {
      return;
    }
    setAuthMode('create');
  });

  loginButton.addEventListener('click', submitAuth);

  keyInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      if (!passwordInput.value.trim()) {
        passwordInput.focus();
        return;
      }
      submitAuth();
    }
  });

  passwordInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      submitAuth();
    }
  });

  nicknameInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      submitAuth();
    }
  });

  discordInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      submitAuth();
    }
  });

  codeInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      submitAuth();
    }
  });

  passwordToggle.addEventListener('click', () => {
    const visible = passwordInput.type === 'password';
    passwordInput.type = visible ? 'text' : 'password';
    passwordToggle.classList.toggle('is-shown', visible);
    passwordToggle.setAttribute('aria-pressed', visible ? 'true' : 'false');
    const label = visible ? 'Скрыть пароль' : 'Показать пароль';
    passwordToggle.title = label;
    passwordToggle.setAttribute('aria-label', label);
    passwordInput.focus();
  });

  authSealButton.addEventListener('click', () => {
    vscode.postMessage({ type: 'openSeal' });
  });

  profileButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = profileMenu.hidden;
    projectMenu.hidden = true;
    projectButton.setAttribute('aria-expanded', 'false');
    if (!willOpen) {
      pendingProfile = null;
      renderProfiles();
    }
    profileMenu.hidden = !willOpen;
    profileButton.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen) {
      updateOverlay(profileList, profileBar, profileThumb);
    }
  });

  projectCreate?.addEventListener('click', (event) => {
    event.stopPropagation();
    if (!(projectCreate instanceof HTMLButtonElement) || projectCreate.disabled || projectCreate.hidden) {
      return;
    }
    closeMenus();
    vscode.postMessage({ type: 'openProjectCreate' });
  });

  projectButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const willOpen = projectMenu.hidden;
    pendingProfile = null;
    profileMenu.hidden = true;
    profileButton.setAttribute('aria-expanded', 'false');
    renderProfiles();
    projectMenu.hidden = !willOpen;
    projectButton.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen) {
      updateOverlay(projectList, projectBar, projectThumb);
    }
  });

  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Node)) {
      return;
    }
    if (!profileDrop.contains(target)) {
      if (!profileMenu.hidden) {
        pendingProfile = null;
        profileMenu.hidden = true;
        profileButton.setAttribute('aria-expanded', 'false');
        renderProfiles();
      }
    }
    if (!projectDrop.contains(target)) {
      projectMenu.hidden = true;
      projectButton.setAttribute('aria-expanded', 'false');
    }
    if (fixMenu && !fixMenu.hidden && !fixMenu.contains(target)) {
      closeFixMenu();
    }
    const inTextMenu = (textMenu && textMenu.contains(target)) || (textToneMenu && textToneMenu.contains(target));
    if (!inTextMenu && ((textMenu && !textMenu.hidden) || (textToneMenu && !textToneMenu.hidden))) {
      closeTextMenus();
    }
    const inTaskMenu = taskMenu && taskMenu.contains(target);
    if (taskMenu && !taskMenu.hidden && !inTaskMenu) {
      closeTaskMenu();
    }
    if (taskPanel && !taskPanel.hidden && !taskPanel.contains(target) && !inTaskMenu) {
      closeTaskPanel();
    }
    if (attachPanel && !attachPanel.hidden && !attachPanel.contains(target) && !inTaskMenu) {
      closeAttachPanel();
    }
    if (taskConfirm && !taskConfirm.hidden && !taskConfirm.contains(target) && !inTaskMenu) {
      closeTaskConfirm();
    }
    if (pageLoadPanel && !pageLoadPanel.hidden && !pageLoadPanel.contains(target)) {
      closePageLoad();
    }
  });

  function focusedField() {
    const active = document.activeElement;
    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
      return active;
    }
    return null;
  }

  function selectAllInFocusedField() {
    const field = focusedField();
    if (!field || field.disabled || field.readOnly) {
      return false;
    }
    field.select();
    return true;
  }

  document.addEventListener(
    'keydown',
    (event) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) {
        return;
      }
      if (event.key.toLowerCase() !== 'a') {
        return;
      }
      if (!selectAllInFocusedField()) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
    },
    true,
  );

  let clampingSelect = false;
  document.addEventListener('selectionchange', () => {
    if (clampingSelect) {
      return;
    }
    const field = focusedField();
    if (!field) {
      return;
    }
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      return;
    }
    const range = sel.getRangeAt(0);
    if (field.contains(range.startContainer) && field.contains(range.endContainer)) {
      return;
    }
    clampingSelect = true;
    field.select();
    sel.removeAllRanges();
    clampingSelect = false;
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
      return;
    }
    if (mediaShade && !mediaShade.hidden) {
      closeMediaShade();
      return;
    }
    if (jiraCreate && !jiraCreate.hidden) {
      closeJiraCreate();
      return;
    }
    if (jiraAuth && !jiraAuth.hidden) {
      closeJiraAuth();
      return;
    }
    if (taskPanel && !taskPanel.hidden) {
      closeTaskPanel();
      return;
    }
    if (attachPanel && !attachPanel.hidden) {
      closeAttachPanel();
      return;
    }
    if (taskConfirm && !taskConfirm.hidden) {
      closeTaskConfirm();
      return;
    }
    if (taskMenu && !taskMenu.hidden) {
      closeTaskMenu();
      return;
    }
    if ((textToneMenu && !textToneMenu.hidden) || (textMenu && !textMenu.hidden)) {
      closeTextMenus();
      return;
    }
    if (fixMenu && !fixMenu.hidden) {
      closeFixMenu();
      return;
    }
    closePageLoad();
  });

  const PAGES = ['bags', 'fixes'];
  let wheelLock = false;

  function selectPage(next) {
    page = next;
    paintChrome();
    if (page === 'bags') {
      updateBar();
    }
    if (page === 'fixes') {
      updateFixesBar();
    }
  }

  function removeSyncBackdrop() {
    const backdrop = document.getElementById('sync-backdrop');
    if (backdrop) {
      backdrop.remove();
    }
  }

  function setSyncBusy(busy) {
    syncBusy = busy;
    if (pageSync) {
      pageSync.classList.toggle('is-busy', busy);
      pageSync.disabled = busy || !canWriteFix;
    }
    const panel = document.getElementById('sync-panel');
    if (panel) {
      panel.classList.toggle('is-busy', busy);
      if (!busy) {
        panel.querySelectorAll('button .spinner').forEach((node) => node.remove());
        const start = document.getElementById('sync-start');
        if (start instanceof HTMLButtonElement) {
          start.disabled = false;
        }
      }
    }
  }

  function paintSyncSpinner(button) {
    if (!(button instanceof HTMLButtonElement) || button.querySelector('.spinner')) {
      return;
    }
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    spinner.setAttribute('aria-hidden', 'true');
    button.disabled = true;
    button.prepend(spinner);
  }

  function closeSyncPanels() {
    syncTicket += 1;
    syncWanted = false;
    syncRows = [];
    removeSyncBackdrop();
    setSyncBusy(false);
  }

  function syncField(labelText, id, placeholder) {
    const field = document.createElement('label');
    field.className = 'bf-project-field';
    const name = document.createElement('span');
    name.textContent = labelText;
    const input = document.createElement('input');
    input.id = id;
    input.type = 'text';
    input.spellcheck = false;
    input.autocomplete = 'off';
    if (placeholder) {
      input.placeholder = placeholder;
    }
    field.append(name, input);
    return { field: field, input: input };
  }

  function openSyncAsk() {
    if (!canWriteFix || syncBusy) {
      return;
    }
    closeSyncPanels();
    syncWanted = true;
    const backdrop = document.createElement('div');
    backdrop.id = 'sync-backdrop';
    backdrop.className = 'bf-project-backdrop';
    const panel = document.createElement('form');
    panel.id = 'sync-panel';
    panel.className = 'bf-project-panel bf-sync-panel';
    const heading = document.createElement('h2');
    heading.textContent = 'Запустить синхронизацию дискорда и таблиц?';
    const codeField = syncField('Проверочный код', 'sync-code', '');
    const idField = syncField('fix_id', 'sync-ids', '1, 2, 3');
    const error = document.createElement('p');
    error.className = 'error bf-project-error';
    error.hidden = true;
    const actions = document.createElement('div');
    actions.className = 'bf-sync-actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'bf-sync-cancel';
    cancel.textContent = 'Отмена';
    const start = document.createElement('button');
    start.type = 'submit';
    start.id = 'sync-start';
    start.className = 'bf-project-save';
    start.textContent = 'Запустить';
    actions.append(cancel, start);
    panel.append(heading, codeField.field, idField.field, error, actions);
    panel.addEventListener('submit', (event) => {
      event.preventDefault();
      if (syncBusy) {
        return;
      }
      const code = codeField.input.value.trim();
      const fixIds = idField.input.value.trim();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)) {
        error.hidden = false;
        error.textContent = 'Код не принят';
        return;
      }
      if (fixIds && !/^\d+(\s*,\s*\d+)*$/.test(fixIds)) {
        error.hidden = false;
        error.textContent = 'fix_id: целые числа через запятую';
        return;
      }
      error.hidden = true;
      error.textContent = '';
      setSyncBusy(true);
      paintSyncSpinner(start);
      vscode.postMessage({ type: 'syncScan', code: code, fixIds: fixIds, ticket: syncTicket });
    });
    cancel.addEventListener('click', () => {
      if (!syncBusy) {
        closeSyncPanels();
      }
    });
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop && !syncBusy) {
        closeSyncPanels();
      }
    });
    backdrop.append(panel);
    document.body.append(backdrop);
    codeField.input.focus();
  }

  function showSyncList(notice, rows) {
    syncRows = rows
      .filter((row) => row && typeof row.fixId === 'number')
      .map((row) => ({
        fixId: row.fixId,
        replyIds: Array.isArray(row.replyIds) ? row.replyIds.filter((id) => typeof id === 'string') : [],
        notice: '',
      }));
    removeSyncBackdrop();
    syncWanted = true;
    setSyncBusy(false);
    const backdrop = document.createElement('div');
    backdrop.id = 'sync-backdrop';
    backdrop.className = 'bf-project-backdrop';
    const panel = document.createElement('div');
    panel.id = 'sync-panel';
    panel.className = 'bf-project-panel bf-sync-panel';
    const heading = document.createElement('h2');
    heading.textContent = 'Синхронизация Discord';
    const note = document.createElement('p');
    note.id = 'sync-note';
    note.className = 'bf-sync-note';
    note.hidden = !notice;
    note.textContent = notice || '';
    const empty = document.createElement('p');
    empty.id = 'sync-empty';
    empty.className = 'bf-sync-empty';
    empty.textContent = 'Дыр нет';
    const wrap = document.createElement('div');
    wrap.className = 'bf-sync-list-wrap';
    const list = document.createElement('div');
    list.id = 'sync-list';
    list.className = 'bf-sync-list';
    const bar = document.createElement('div');
    bar.className = 'bf-overlay';
    bar.hidden = true;
    const thumb = document.createElement('div');
    thumb.className = 'bf-overlay-thumb';
    bar.append(thumb);
    list.addEventListener('scroll', () => updateOverlay(list, bar, thumb));
    wrap.append(list, bar);
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'bf-sync-cancel';
    close.textContent = 'Закрыть';
    close.addEventListener('click', () => closeSyncPanels());
    panel.append(heading, note, empty, wrap, close);
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop && !syncBusy) {
        closeSyncPanels();
      }
    });
    backdrop.append(panel);
    document.body.append(backdrop);
    renderSyncList();
  }

  function renderSyncList() {
    const list = document.getElementById('sync-list');
    const empty = document.getElementById('sync-empty');
    const wrap = list ? list.parentElement : null;
    const bar = wrap ? wrap.querySelector('.bf-overlay') : null;
    const thumb = wrap ? wrap.querySelector('.bf-overlay-thumb') : null;
    if (!list || !empty) {
      return;
    }
    const hasRows = syncRows.length > 0;
    empty.hidden = hasRows;
    list.hidden = !hasRows;
    list.replaceChildren();
    syncRows.forEach((row) => {
      const line = document.createElement('div');
      line.className = 'bf-sync-row';
      const id = document.createElement('span');
      id.className = 'bf-sync-id';
      id.textContent = String(row.fixId);
      const ids = document.createElement('span');
      ids.className = 'bf-sync-ids';
      ids.textContent = row.replyIds.join(', ');
      ids.title = row.replyIds.join(', ');
      const go = document.createElement('button');
      go.type = 'button';
      go.className = 'bf-sync-go';
      go.textContent = 'Синхронизировать';
      go.disabled = syncBusy || !canWriteFix;
      go.addEventListener('click', () => {
        if (syncBusy || !canWriteFix) {
          return;
        }
        setSyncBusy(true);
        paintSyncSpinner(go);
        vscode.postMessage({ type: 'syncFix', fixId: row.fixId, ticket: syncTicket });
      });
      line.append(id, ids, go);
      list.append(line);
      if (row.notice) {
        const note = document.createElement('p');
        note.className = 'error bf-sync-row-note';
        note.textContent = row.notice;
        list.append(note);
      }
    });
    if (list && bar && thumb) {
      window.requestAnimationFrame(() => updateOverlay(list, bar, thumb));
    }
  }

  function onSyncScan(message) {
    if (message.ticket !== syncTicket || !syncWanted) {
      return;
    }
    if (message.ok !== true) {
      setSyncBusy(false);
      const error = document.querySelector('#sync-panel .bf-project-error');
      if (error) {
        error.hidden = false;
        error.textContent = typeof message.notice === 'string' && message.notice ? message.notice : 'Не удалось отправить';
      }
      return;
    }
    showSyncList(typeof message.notice === 'string' ? message.notice : '', Array.isArray(message.rows) ? message.rows : []);
  }

  function onSyncFix(message) {
    if (message.ticket !== syncTicket) {
      return;
    }
    setSyncBusy(false);
    if (!syncWanted || typeof message.fixId !== 'number') {
      return;
    }
    const replyIds = Array.isArray(message.replyIds)
      ? message.replyIds.filter((id) => typeof id === 'string')
      : [];
    if (message.ok === true && replyIds.length === 0) {
      syncRows = syncRows.filter((row) => row.fixId !== message.fixId);
    } else {
      const row = syncRows.find((item) => item.fixId === message.fixId);
      if (row) {
        if (replyIds.length > 0) {
          row.replyIds = replyIds;
        }
        row.notice = typeof message.notice === 'string' ? message.notice : '';
      }
    }
    renderSyncList();
  }

  pageRefresh.addEventListener('click', () => {
    if (pageRefresh.disabled) {
      return;
    }
    vscode.postMessage({ type: 'refreshPages' });
  });

  if (pageSync) {
    pageSync.addEventListener('click', () => {
      if (pageSync.disabled) {
        return;
      }
      openSyncAsk();
    });
  }

  pageBags.addEventListener('click', () => {
    selectPage('bags');
  });

  pageFixes.addEventListener('click', () => {
    selectPage('fixes');
  });

  pageBags.addEventListener('dblclick', (event) => {
    event.preventDefault();
    openPageLoad('bags', pageBags);
  });

  pageFixes.addEventListener('dblclick', (event) => {
    event.preventDefault();
    openPageLoad('fixes', pageFixes);
  });

  function clampPageLoad(raw) {
    const parsed = Math.round(Number(raw));
    if (!Number.isFinite(parsed)) {
      return 10;
    }
    return Math.min(100, Math.max(1, parsed));
  }

  function pageLoadCount(which) {
    return which === 'fixes' ? fixesPageSize : bagsPageSize;
  }

  function ensurePageLoad() {
    if (pageLoadPanel) {
      return;
    }
    const panel = document.createElement('div');
    panel.id = 'page-load-panel';
    panel.className = 'bf-page-load';
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    const title = document.createElement('div');
    title.className = 'bf-page-load-title';
    const label = document.createElement('label');
    label.className = 'bf-page-load-label';
    label.htmlFor = 'page-load-range';
    label.textContent = 'Грузить за запрос';
    const row = document.createElement('div');
    row.className = 'bf-page-load-row';
    const range = document.createElement('input');
    range.id = 'page-load-range';
    range.type = 'range';
    range.min = '1';
    range.max = '100';
    range.step = '1';
    const value = document.createElement('span');
    value.className = 'bf-page-load-value';
    const note = document.createElement('p');
    note.className = 'bf-page-load-note';
    note.textContent = 'Сколько сообщений запрашивать за один раз. Возьмётся при обновлении и подгрузке.';
    const threadRow = document.createElement('label');
    threadRow.className = 'bf-page-load-check';
    const threadInput = document.createElement('input');
    threadInput.id = 'page-load-thread';
    threadInput.type = 'checkbox';
    const threadText = document.createElement('span');
    threadText.textContent = 'Отображать тред при загрузке сообщений';
    threadRow.append(threadInput, threadText);
    row.append(range, value);
    panel.append(title, label, row, note, threadRow);
    threadInput.addEventListener('change', () => {
      const next = threadInput.checked;
      if (next === bagsShowThread) {
        return;
      }
      bagsShowThread = next;
      vscode.postMessage({ type: 'setBagsShowThread', value: next });
    });
    range.addEventListener('input', () => {
      const next = clampPageLoad(range.value);
      value.textContent = String(next);
      const field = pageLoadFor === 'fixes' ? 'fixesPageSize' : 'bagsPageSize';
      if (field === 'fixesPageSize') {
        fixesPageSize = next;
      } else {
        bagsPageSize = next;
      }
      vscode.postMessage({ type: 'setPageSize', field: field, value: next });
    });
    document.body.append(panel);
    pageLoadPanel = panel;
    pageLoadTitle = title;
    pageLoadRange = range;
    pageLoadValue = value;
    pageLoadThread = threadRow;
    pageLoadThreadInput = threadInput;
  }

  function paintBagsShowThread() {
    if (pageLoadThread) {
      pageLoadThread.hidden = pageLoadFor !== 'bags';
    }
    if (pageLoadThreadInput) {
      pageLoadThreadInput.checked = bagsShowThread;
    }
  }

  function openPageLoad(which, anchor) {
    ensurePageLoad();
    pageLoadFor = which;
    pageLoadTitle.textContent = which === 'fixes' ? 'Релизный фикс' : 'Баги';
    const count = pageLoadCount(which);
    pageLoadRange.value = String(count);
    pageLoadValue.textContent = String(count);
    paintBagsShowThread();
    placeNear(pageLoadPanel, anchor, 8, 48);
  }

  function closePageLoad() {
    pageLoadFor = '';
    if (pageLoadPanel) {
      pageLoadPanel.hidden = true;
    }
  }

  function paintPageLoad() {
    if (!pageLoadPanel || pageLoadPanel.hidden || !pageLoadRange || !pageLoadValue) {
      return;
    }
    const count = pageLoadCount(pageLoadFor);
    if (document.activeElement !== pageLoadRange) {
      pageLoadRange.value = String(count);
    }
    pageLoadValue.textContent = String(count);
  }

  function applyPageSizes(message) {
    const dragging = pageLoadRange && document.activeElement === pageLoadRange ? pageLoadFor : '';
    if (dragging !== 'bags' && typeof message.bagsPageSize === 'number') {
      bagsPageSize = clampPageLoad(message.bagsPageSize);
    }
    if (dragging !== 'fixes' && typeof message.fixesPageSize === 'number') {
      fixesPageSize = clampPageLoad(message.fixesPageSize);
    }
    paintPageLoad();
  }

  // Horizontal wheel / shift+wheel switches tabs, same sign and lock as the Syn3 pager.
  document.addEventListener(
    'wheel',
    (event) => {
      if (!sessionOn || PAGES.length < 2) {
        return;
      }
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        return;
      }
      event.preventDefault();
      if (wheelLock) {
        return;
      }
      wheelLock = true;
      const index = PAGES.indexOf(page);
      if (index >= 0) {
        // Wheel up / clockwise → right (next tab). Same sign as shift+wheel deltaX.
        let next = event.deltaX < 0 ? index + 1 : index - 1;
        next = ((next % PAGES.length) + PAGES.length) % PAGES.length;
        selectPage(PAGES[next]);
      }
      window.setTimeout(() => {
        wheelLock = false;
      }, 320);
    },
    { passive: false },
  );

  filterAndroid.addEventListener('click', () => {
    draftAndroid = !draftAndroid;
    paintToneFilters();
  });

  filterIos.addEventListener('click', () => {
    draftIos = !draftIos;
    paintToneFilters();
  });

  filterErrors.addEventListener('click', () => {
    draftErrors = !draftErrors;
    paintToneFilters();
  });

  filterIdeas.addEventListener('click', () => {
    draftIdeas = !draftIdeas;
    paintToneFilters();
  });

  filterMessages.addEventListener('click', () => {
    draftMessages = !draftMessages;
    paintToneFilters();
  });

  filterWithoutTask.addEventListener('click', () => {
    draftWithoutTask = !draftWithoutTask;
    paintToneFilters();
  });

  filterWithoutFix.addEventListener('click', () => {
    draftWithoutFix = !draftWithoutFix;
    paintToneFilters();
  });

  filterApply.addEventListener('click', () => {
    commitFilters();
  });

  sortOrder.addEventListener('click', () => {
    if (searchNow().ran) {
      return;
    }
    const which = page === 'fixes' ? 'fixes' : 'bags';
    sortOldest[which] = !sortOldest[which];
    paintSort();
    vscode.postMessage({ type: 'toggleSort', page: which });
  });

  searchOpen?.addEventListener('click', () => {
    const state = searchNow();
    if (!state.open) {
      state.open = true;
      paintSearchChrome();
      searchInput?.focus();
      return;
    }
    runSearch();
  });
  searchClose?.addEventListener('click', () => {
    closeSearchUi();
  });
  searchInput?.addEventListener('input', () => {
    searchNow().query = searchInput.value;
  });
  searchInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      runSearch();
    }
  });
  searchError?.addEventListener('click', () => {
    toggleSearchChip('error');
  });
  searchIdea?.addEventListener('click', () => {
    toggleSearchChip('idea');
  });

  fontGrow.addEventListener('click', () => {
    if (!fontGrow.disabled) {
      vscode.postMessage({ type: 'stepQuote', delta: 0.05 });
    }
  });

  fontShrink.addEventListener('click', () => {
    if (!fontShrink.disabled) {
      vscode.postMessage({ type: 'stepQuote', delta: -0.05 });
    }
  });

  collapseButton.addEventListener('click', () => {
    const articles = threadArticles();
    const anyOpen = articles.some((article) => threadWantsOpen(article));
    if (anyOpen) {
      articles.forEach((article) => {
        const id = article.dataset.id;
        if (id && threadWantsOpen(article)) {
          userClosed.add(id);
          revealOnArrival.delete(id);
          closeThread(article);
        }
      });
      syncCollapse();
      return;
    }
    articles.forEach((article) => {
      const id = article.dataset.id;
      if (!id || article.classList.contains('is-open')) {
        return;
      }
      if (opening.has(id)) {
        userClosed.delete(id);
        revealOnArrival.add(id);
        return;
      }
      if (!loadedThreads.has(id)) {
        return;
      }
      userClosed.delete(id);
      revealOnArrival.add(id);
      opening.add(id);
      vscode.postMessage({ type: 'openThread', id: id, reveal: true });
    });
    syncCollapse();
  });

  explorerButton.addEventListener('click', () => {
    vscode.postMessage({ type: 'toggleExplorer' });
  });

  sealButton.addEventListener('click', () => {
    vscode.postMessage({ type: 'openSeal' });
  });

  settingsButton.addEventListener('click', () => {
    vscode.postMessage({ type: 'openSettings' });
  });

  talkForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    sendTalk();
  });
  talkInput?.addEventListener('input', () => syncTalk());
  talkDialogInput?.addEventListener('input', () => {
    resizeDialog();
    syncSpark('talk-dialog');
    syncSpark('talk');
  });
  document.querySelectorAll('.bf-text-spark').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      openTextMenu(button);
    });
  });
  textMenu?.addEventListener('click', (event) => {
    const target = event.target;
    const item = target instanceof Element ? target.closest('[data-action]') : null;
    if (!(item instanceof HTMLButtonElement) || !textMenu) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const field = textMenu.dataset.field || '';
    const action = item.dataset.action || '';
    if (item.disabled) {
      return;
    }
    if (action === 'suggest') {
      openToneMenu(item);
      return;
    }
    startRewrite(field, action);
  });
  textToneMenu?.addEventListener('click', (event) => {
    const target = event.target;
    const item = target instanceof Element ? target.closest('[data-tone]') : null;
    if (!(item instanceof HTMLButtonElement) || !textMenu) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    startRewrite(textMenu.dataset.field || '', 'suggest', item.dataset.tone || '');
  });
  talkInput?.addEventListener('scroll', () => {
    if (talkBar && talkThumb) {
      updateOverlay(talkInput, talkBar, talkThumb);
    }
  });
  talkInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      sendTalk();
    }
  });
  talkSend?.addEventListener('click', (event) => {
    event.preventDefault();
    sendTalk();
  });
  talkFix?.addEventListener('change', () => {
    syncDialogAvailability();
  });
  talkAndroid?.addEventListener('change', () => {
    keepOneOs(talkAndroid, talkIos, talkAndroid);
  });
  talkIos?.addEventListener('change', () => {
    keepOneOs(talkAndroid, talkIos, talkIos);
  });
  talkThanks?.addEventListener('change', () => {
    paintThanks();
  });
  talkRelease?.addEventListener('change', () => {
    paintReleaseName();
  });
  talkDialog?.addEventListener('change', () => {
    if (talkDialog.checked && dialogAllowed()) {
      fillDialog();
    }
    syncDialogAvailability();
  });
  talkDialogInput?.addEventListener('input', () => resizeDialog());
  talkDialogInput?.addEventListener('scroll', () => {
    if (talkDialogInput && talkDialogBar && talkDialogThumb) {
      updateOverlay(talkDialogInput, talkDialogBar, talkDialogThumb);
    }
  });
  fixEditForm?.addEventListener('submit', (event) => event.preventDefault());
  fixClose?.addEventListener('click', (event) => {
    event.preventDefault();
    closeFixEdit();
  });
  fixMenuEdit?.addEventListener('click', (event) => {
    event.preventDefault();
    const id = fixMenu ? fixMenu.dataset.id || '' : '';
    closeFixMenu();
    openFixEdit(id);
  });
  taskMenuCreate?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const parentId = taskParentId;
    closeTaskMenu();
    if (!parentId) {
      return;
    }
    vscode.postMessage({ type: 'openJiraCreate', parentId: parentId });
  });
  taskMenuDuplicate?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const parentId = taskParentId;
    const value = taskMenuDuplicate.dataset.value === 'true';
    closeTaskMenu();
    if (!parentId || duplicateBusy.has(parentId)) {
      return;
    }
    duplicateBusy.add(parentId);
    vscode.postMessage({ type: 'setDuplicate', id: parentId, value: value });
  });
  taskMenuLink?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    openTaskPanel(taskAnchor);
  });
  taskMenuAttach?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    openAttachPanel(taskAnchor);
  });
  attachInput?.addEventListener('input', () => syncAttachSave());
  attachInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      submitAttach();
    }
  });
  attachSave?.addEventListener('click', (event) => {
    event.preventDefault();
    submitAttach();
  });
  taskMenuEdit?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const parentId = taskParentId;
    const replyId = taskReplyId;
    const url = taskMenu ? taskMenu.dataset.url || '' : '';
    const anchor = taskAnchor;
    closeTaskMenu();
    if (!parentId || !url) {
      return;
    }
    if (!looksLikeJiraIssue(url)) {
      taskParentId = parentId;
      taskReplyId = replyId;
      taskAnchor = anchor;
      if (taskMenu) {
        taskMenu.dataset.url = url;
      }
      openTaskPanel(anchor);
      return;
    }
    beginJiraEdit(parentId, replyId, url);
  });
  taskMenuDelete?.addEventListener('click', (event) => {
    event.preventDefault();
    event.stopPropagation();
    openTaskConfirm();
  });
  taskInput?.addEventListener('input', () => syncTaskSave());
  taskInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      submitTask();
    }
  });
  taskSave?.addEventListener('click', (event) => {
    event.preventDefault();
    submitTask();
  });
  taskConfirmYes?.addEventListener('click', (event) => {
    event.preventDefault();
    submitTaskDelete();
  });
  taskConfirmNo?.addEventListener('click', (event) => {
    event.preventDefault();
    closeTaskConfirm();
  });
  jiraAuthCard?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitJiraAuth();
  });
  jiraEmail?.addEventListener('input', () => syncJiraAuth());
  jiraToken?.addEventListener('input', () => syncJiraAuth());
  jiraSite?.addEventListener('input', () => syncJiraAuth());
  jiraAuthCancel?.addEventListener('click', (event) => {
    event.preventDefault();
    closeJiraAuth();
  });
  jiraAuth?.addEventListener('click', (event) => {
    if (event.target === jiraAuth) {
      closeJiraAuth();
    }
  });
  jiraCreateCard?.addEventListener('submit', (event) => {
    event.preventDefault();
    submitJiraCreate();
  });
  jiraClose?.addEventListener('click', (event) => {
    event.preventDefault();
    closeJiraCreate();
  });
  jiraCreate?.addEventListener('click', (event) => {
    if (event.target === jiraCreate) {
      closeJiraCreate();
    }
  });
  jiraEpicLink?.addEventListener('click', (event) => {
    event.preventDefault();
    const url = jiraEpic ? jiraEpic.url : '';
    if (!url) {
      return;
    }
    vscode.postMessage({ type: 'openTaskLink', url: url });
  });
  jiraTypeBug?.addEventListener('click', () => {
    if (jiraBusy) {
      return;
    }
    jiraType = 'Bug';
    paintJiraType();
  });
  jiraTypeIdea?.addEventListener('click', () => {
    if (jiraBusy) {
      return;
    }
    jiraType = 'DevTaskFrontend';
    paintJiraType();
  });
  jiraResize?.addEventListener('pointerdown', (event) => {
    if (!jiraCreateCard || !jiraCreate) {
      return;
    }
    event.preventDefault();
    const box = jiraCreateCard.getBoundingClientRect();
    jiraDrag = { x: event.clientX, y: event.clientY, w: box.width, h: box.height };
    jiraResize.setPointerCapture(event.pointerId);
  });
  jiraResize?.addEventListener('pointermove', (event) => {
    if (!jiraDrag || !jiraCreateCard || !jiraCreate) {
      return;
    }
    const room = jiraCreate.getBoundingClientRect();
    const width = Math.min(Math.max(400, room.width - 32), Math.max(400, jiraDrag.w + event.clientX - jiraDrag.x));
    const height = Math.min(Math.max(600, room.height - 32), Math.max(600, jiraDrag.h + event.clientY - jiraDrag.y));
    jiraCreateCard.style.width = width + 'px';
    jiraCreateCard.style.height = height + 'px';
    syncJiraShade();
  });
  jiraResize?.addEventListener('pointerup', () => {
    jiraDrag = null;
  });
  jiraResize?.addEventListener('pointercancel', () => {
    jiraDrag = null;
  });
  jiraSearch?.addEventListener('input', () => queueJiraSearch());
  jiraSearch?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  });
  jiraTitle?.addEventListener('input', () => syncJiraSave());
  if (jiraBody) {
    const jiraBodyWatch = new MutationObserver(() => {
      if (jiraHistoryLock || jiraComposeOpen) {
        return;
      }
      commitJiraHistory();
    });
    jiraBodyWatch.observe(jiraBody, { childList: true, subtree: true, characterData: true });
  }
  jiraBody?.addEventListener('beforeinput', (event) => {
    if (event.inputType === 'historyUndo') {
      event.preventDefault();
      undoJiraHistory();
      return;
    }
    if (event.inputType === 'historyRedo') {
      event.preventDefault();
      redoJiraHistory();
      return;
    }
    if (event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak') {
      event.preventDefault();
      breakJiraLine();
      return;
    }
    if (event.inputType === 'insertCompositionText' || event.isComposing) {
      if (!jiraComposeOpen) {
        touchJiraCaret();
        jiraComposeOpen = true;
      }
      return;
    }
    touchJiraCaret();
  });
  jiraBody?.addEventListener('input', (event) => {
    if (event.isComposing) {
      return;
    }
    jiraComposeOpen = false;
    commitJiraHistory();
    syncJiraSave();
    syncJiraShade();
  });
  jiraBody?.addEventListener('compositionend', () => {
    jiraComposeOpen = false;
    commitJiraHistory();
    syncJiraSave();
    syncJiraShade();
  });
  jiraBody?.addEventListener('scroll', () => syncJiraShade());
  jiraBody?.addEventListener('keydown', (event) => {
    const chord = (event.metaKey || event.ctrlKey) && !event.altKey;
    const key = event.key.toLowerCase();
    if (chord && key === 'z') {
      event.preventDefault();
      if (event.shiftKey) {
        redoJiraHistory();
      } else {
        undoJiraHistory();
      }
      return;
    }
    if (chord && !event.shiftKey && key === 'y') {
      event.preventDefault();
      redoJiraHistory();
      return;
    }
    if (event.key !== 'Enter' || event.isComposing) {
      return;
    }
    event.preventDefault();
    breakJiraLine();
  });
  jiraBody?.addEventListener('paste', (event) => {
    event.preventDefault();
    const text = event.clipboardData ? event.clipboardData.getData('text/plain') : '';
    touchJiraCaret();
    insertJiraText(text);
    commitJiraHistory();
    syncJiraSave();
    syncJiraShade();
  });
  jiraBody?.addEventListener('dragover', (event) => {
    const files = event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files');
    if (!jiraMediaDrag && !files) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = jiraMediaDrag ? 'copy' : 'none';
    }
  });
  jiraBody?.addEventListener('drop', (event) => {
    const url = jiraMediaDrag || (event.dataTransfer ? event.dataTransfer.getData('text/plain') : '');
    if (!jiraMedia.some((item) => item.url === url)) {
      if (event.dataTransfer && Array.from(event.dataTransfer.types).includes('Files')) {
        event.preventDefault();
      }
      return;
    }
    event.preventDefault();
    insertJiraMedia(url, event.clientX, event.clientY);
  });
  jiraHits?.addEventListener('scroll', () => {
    if (jiraHits && jiraHitsBar && jiraHitsThumb) {
      updateOverlay(jiraHits, jiraHitsBar, jiraHitsThumb);
    }
  });
  jiraForm?.addEventListener('scroll', () => syncJiraShade());
  jiraCreate?.addEventListener('scroll', () => syncJiraShade());
  fixAndroid?.addEventListener('change', () => {
    keepOneOs(fixAndroid, fixIos, fixAndroid);
  });
  fixIos?.addEventListener('change', () => {
    keepOneOs(fixAndroid, fixIos, fixIos);
  });
  fixDialogToggle?.addEventListener('change', () => {
    const on = fixDialogToggle.checked;
    if (fixDialogField) {
      fixDialogField.hidden = !on;
    }
    if (on && fixDialogInput) {
      fixDialogInput.value = fixEditSavedDialog;
      resizeFixDialog();
    }
    syncSpark('fix-dialog');
    syncSpark('fix');
  });
  fixInput?.addEventListener('input', () => {
    resizeFix();
    syncFixEdit();
  });
  fixInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      sendFixEdit();
    }
  });
  fixInput?.addEventListener('scroll', () => {
    if (fixInput && fixBar && fixThumb) {
      updateOverlay(fixInput, fixBar, fixThumb);
    }
  });
  fixDialogInput?.addEventListener('input', () => {
    resizeFixDialog();
    syncSpark('fix-dialog');
    syncSpark('fix');
  });
  fixDialogInput?.addEventListener('scroll', () => {
    if (fixDialogInput && fixDialogBar && fixDialogThumb) {
      updateOverlay(fixDialogInput, fixDialogBar, fixDialogThumb);
    }
  });
  fixSend?.addEventListener('click', (event) => {
    event.preventDefault();
    sendFixEdit();
  });
  syncTalk();
  syncFixEdit();
  syncDialogAvailability();

  profileList.addEventListener('scroll', () => updateOverlay(profileList, profileBar, profileThumb));
  projectList.addEventListener('scroll', () => updateOverlay(projectList, projectBar, projectThumb));

  list.addEventListener('scroll', () => {
    updateBar();
    if (applying) {
      return;
    }
    anchored = followingLive(list, chips);
    if (loading || !hasMore) {
      return;
    }
    if (list.scrollHeight <= list.clientHeight) {
      return;
    }
    if (list.scrollTop <= 12) {
      requestOlder();
    }
  });

  function updateFixesBar() {
    if (!fixesList || !fixesBar || !fixesThumb) {
      return;
    }
    const overflow = fixesList.scrollHeight - fixesList.clientHeight;
    if (overflow <= 1) {
      fixesBar.hidden = true;
      return;
    }
    fixesBar.hidden = false;
    const paint = () => {
      const track = fixesBar.clientHeight;
      if (track === 0) {
        return;
      }
      const thumbHeight = Math.max(16, (fixesList.clientHeight / fixesList.scrollHeight) * track);
      const maxTop = Math.max(0, track - thumbHeight);
      const top = (fixesList.scrollTop / overflow) * maxTop;
      fixesThumb.style.height = thumbHeight + 'px';
      fixesThumb.style.transform = 'translateY(' + top + 'px)';
    };
    if (fixesBar.clientHeight === 0) {
      requestAnimationFrame(paint);
      return;
    }
    paint();
  }

  function openFixMenu(x, y, id) {
    if (!canWriteFix || fixEditBusy || !fixMenu) {
      return;
    }
    fixMenu.dataset.id = id;
    fixMenu.hidden = false;
    fixMenu.style.left = '0px';
    fixMenu.style.top = '0px';
    const rect = fixMenu.getBoundingClientRect();
    const left = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const top = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
    fixMenu.style.left = left + 'px';
    fixMenu.style.top = top + 'px';
  }

  function closeFixMenu() {
    if (!fixMenu) {
      return;
    }
    fixMenu.hidden = true;
    fixMenu.dataset.id = '';
  }

  function openFixEdit(id) {
    if (!canWriteFix || fixEditBusy || !fixEditForm || !fixInput) {
      return;
    }
    const chip = releaseById.get(id);
    const release = chip && chip.release;
    if (!chip || !release || !(release.fixId >= 1)) {
      return;
    }
    closeFixMenu();
    fixEditId = id;
    fixEditSavedDialog = typeof release.dialog === 'string' ? release.dialog.trim() : '';
    fixInput.value = typeof chip.text === 'string' ? chip.text : '';
    const on = fixEditSavedDialog.length > 0;
    if (fixDialogToggle) {
      fixDialogToggle.checked = on;
    }
    if (fixDialogInput) {
      fixDialogInput.value = on ? fixEditSavedDialog : '';
    }
    if (fixDialogField) {
      fixDialogField.hidden = !on;
    }
    const code = release.platform === 1 || release.platform === 2 || release.platform === 3 ? release.platform : 3;
    if (fixAndroid) {
      fixAndroid.checked = code !== 2;
    }
    if (fixIos) {
      fixIos.checked = code !== 1;
    }
    fixEditForm.hidden = false;
    syncFixEdit();
    resizeFix();
    if (on) {
      resizeFixDialog();
    }
  }

  function closeFixEdit() {
    if (fixEditBusy) {
      return;
    }
    dropRewrite('fix');
    dropRewrite('fix-dialog');
    fixEditId = '';
    fixEditSavedDialog = '';
    if (fixEditForm) {
      fixEditForm.hidden = true;
    }
    if (fixInput) {
      fixInput.value = '';
    }
    if (fixDialogInput) {
      fixDialogInput.value = '';
    }
    if (fixDialogToggle) {
      fixDialogToggle.checked = false;
    }
    if (fixAndroid) {
      fixAndroid.checked = true;
    }
    if (fixIos) {
      fixIos.checked = true;
    }
    if (fixDialogField) {
      fixDialogField.hidden = true;
    }
    syncFixEdit();
  }

  function syncFixEdit() {
    paintFixSend();
    if (!fixSend || !fixInput) {
      return;
    }
    fixSend.disabled = fixEditBusy || !fixInput.value.trim();
    syncSpark('fix');
    syncSpark('fix-dialog');
  }

  function paintFixSend() {
    if (!fixSend) {
      return;
    }
    const mode = fixEditBusy ? 'loader' : 'send';
    fixSend.classList.toggle('is-sending', fixEditBusy);
    fixSend.setAttribute('aria-busy', fixEditBusy ? 'true' : 'false');
    fixSend.setAttribute('aria-label', fixEditBusy ? 'Отправка' : 'Отправить');
    if (fixSend.dataset.icon === mode && fixSend.firstChild) {
      return;
    }
    const icon = svg('0 0 24 24', '18', '18');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', fixEditBusy ? LOADER_ICON : SEND_ICON);
    path.setAttribute('fill', 'currentColor');
    icon.append(path);
    fixSend.replaceChildren(icon);
    fixSend.dataset.icon = mode;
  }

  function resizeFix() {
    resizeField(fixInput, fixBar, fixThumb, 6);
  }

  function resizeFixDialog() {
    resizeField(fixDialogInput, fixDialogBar, fixDialogThumb, 8);
  }

  function sendFixEdit() {
    if (!canWriteFix || fixEditBusy || !fixInput || !fixInput.value.trim() || !fixEditId) {
      return;
    }
    const chip = releaseById.get(fixEditId);
    const release = chip && chip.release;
    if (!chip || !release || !(release.fixId >= 1)) {
      return;
    }
    const text = fixInput.value;
    if (text.trim().length > 8000) {
      showNotice('Текст длиннее 8000 символов', 'error');
      return;
    }
    const dialogOn = !!(fixDialogToggle && fixDialogToggle.checked);
    let dialog = null;
    if (dialogOn) {
      const quote = fixDialogInput ? fixDialogInput.value.trim() : '';
      if (!quote) {
        showNotice('Для диалога требуется исходный текст', 'error');
        return;
      }
      if (quote.length > 1024) {
        showNotice('Текст диалога длиннее 1024 символов', 'error');
        return;
      }
      dialog = quote;
    }
    const platform = osCode(fixAndroid, fixIos);
    if (platform === 0) {
      return;
    }
    fixEditBusy = true;
    syncFixEdit();
    vscode.postMessage({
      type: 'editFix',
      id: chip.id,
      fixId: release.fixId,
      text: text,
      dialog: dialog,
      platform: platform,
      webhook: release.webhook === true,
    });
  }

  function replaceFixRow(chip) {
    if (!fixesChips || !chip || !chip.id) {
      return;
    }
    releaseById.set(chip.id, chip);
    const current = fixesChips.querySelector(
      ':scope > .talk.is-release[data-id="' + cssEscape(chip.id) + '"]',
    );
    const next = releaseElement(chip);
    if (current) {
      current.replaceWith(next);
    }
    syncDayMarks(fixesChips);
    updateFixesBar();
  }

  function showFixNotice(text) {
    if (!fixesStatus || !fixesWrap) {
      return;
    }
    const notice = typeof text === 'string' ? text : '';
    fixesStatus.hidden = !notice;
    fixesStatus.textContent = notice;
    fixesStatus.classList.toggle('is-nodata', notice === 'Нет данных для загрузки');
    fixesWrap.hidden = Boolean(notice);
  }

  function showFixChips(message) {
    if (!fixesChips || !fixesList) {
      return;
    }
    if ((search.fixes.ran || search.fixes.pending) && message.search !== true) {
      return;
    }
    const incoming = takeChips(message.chips);
    const notice = typeof message.notice === 'string' ? message.notice : '';
    const incremental = message.mode === 'append' || message.mode === 'prepend';
    const searching = message.search === true;
    const editingId = incremental ? '' : fixEditId;
    const editingChip = editingId ? releaseById.get(editingId) : null;
    if (!incremental) {
      releaseById.clear();
      closeFixMenu();
    }
    if (!incremental && incoming.length === 0 && notice) {
      fixesChips.replaceChildren();
      showFixNotice(notice);
      updateFixesBar();
      settleFixEdit(searching, editingId, editingChip);
      return;
    }
    if (!incremental || incoming.length > 0) {
      showFixNotice('');
    }
    const follow = message.mode === 'prepend' ? false : message.mode !== 'append' || followingLive(fixesList, fixesChips);
    if (incremental) {
      const seen = new Set(
        Array.from(fixesChips.querySelectorAll(CHANNEL_ITEM)).map((node) => node.dataset.id),
      );
      const fragment = document.createDocumentFragment();
      incoming.forEach((chip) => {
        if (!seen.has(chip.id)) {
          fragment.appendChild(channelItem(chip));
        }
      });
      if (message.mode === 'prepend') {
        const anchor = fixesChips.querySelector(CHANNEL_ITEM);
        if (anchor) {
          fixesChips.insertBefore(fragment, anchor);
        } else {
          fixesChips.append(fragment);
        }
      } else {
        fixesChips.append(fragment);
      }
    } else {
      fixesChips.replaceChildren();
      const fragment = document.createDocumentFragment();
      incoming.forEach((chip) => fragment.appendChild(channelItem(chip)));
      fixesChips.append(fragment);
    }
    syncDayMarks(fixesChips);
    if (message.search === true) {
      revealSearchHits(fixesChips);
      openAnswered(fixesChips, true);
    }
    if (follow) {
      pinLiveEnd(fixesList, fixesChips);
    }
    updateFixesBar();
    if (!incremental) {
      settleFixEdit(searching, editingId, editingChip);
    }
  }

  function settleFixEdit(searching, editingId, editingChip) {
    if (!editingId || releaseById.has(editingId)) {
      return;
    }
    if (searching && editingChip) {
      releaseById.set(editingId, editingChip);
      return;
    }
    if (!fixEditBusy) {
      closeFixEdit();
    }
  }

  fixesList?.addEventListener('scroll', updateFixesBar);
  window.addEventListener('resize', updateBar);
  window.addEventListener('resize', updateFixesBar);
  window.addEventListener('resize', syncJiraShade);

  window.addEventListener('message', (event) => {
    const message = event.data;
    if (!message || typeof message.type !== 'string') {
      return;
    }
    if (message.type === 'auth') {
      showAuth(
        typeof message.error === 'string' ? message.error : '',
        message.busy === true,
        typeof message.key === 'string' ? message.key : undefined,
      );
      return;
    }
    if (message.type === 'shell') {
      showShell(message);
      return;
    }
    if (message.type === 'projectEdit') {
      openProjectEdit(message);
      return;
    }
    if (message.type === 'projectEditSaved') {
      closeProjectEdit();
      return;
    }
    if (message.type === 'projectEditError') {
      showProjectEditError(
        typeof message.message === 'string' ? message.message : '',
        message.fields,
      );
      return;
    }
    if (message.type === 'projectRights') {
      showProjectRights(message);
      return;
    }
    if (message.type === 'projectRightsSaved') {
      closeProjectRights();
      return;
    }
    if (message.type === 'projectRightsError') {
      showProjectRightsError(typeof message.message === 'string' ? message.message : '');
      return;
    }
    if (message.type === 'profileEdit') {
      openProfileEdit(message);
      return;
    }
    if (message.type === 'profileEditSaved') {
      closeProfileEdit();
      return;
    }
    if (message.type === 'profileEditError') {
      showProfileEditError(typeof message.message === 'string' ? message.message : '');
      return;
    }
    if (message.type === 'fonts') {
      applyFonts(message.fonts);
      return;
    }
    if (message.type === 'pageSizes') {
      applyPageSizes(message);
      return;
    }
    if (message.type === 'bagsShowThread') {
      bagsShowThread = message.value === true;
      paintBagsShowThread();
      return;
    }
    if (message.type === 'locks') {
      locks.clear();
      if (Array.isArray(message.locks)) {
        message.locks.forEach((id) => {
          if (typeof id === 'string' && id) {
            locks.add(id);
          }
        });
      }
      applyLocks();
      chips.querySelectorAll(':scope > .report.is-locked').forEach((article) => {
        if (!article.querySelector('.chevron')) {
          return;
        }
        const id = article.dataset.id;
        if (!id) {
          return;
        }
        revealOnArrival.delete(id);
        if (article.classList.contains('is-open')) {
          closeThread(article);
        }
        if (opening.has(id) || !loadedThreads.has(id)) {
          opening.add(id);
          vscode.postMessage({ type: 'openThread', id: id, reveal: false });
        }
      });
      syncCollapse();
      return;
    }
    if (message.type === 'profileKey') {
      showKeyError(typeof message.error === 'string' ? message.error : '');
      return;
    }
    if (message.type === 'status') {
      showStatus(typeof message.text === 'string' ? message.text : '', message.spin === true);
      return;
    }
    if (message.type === 'refreshing') {
      const busy = message.active === true;
      pageRefresh.classList.toggle('is-busy', busy);
      pageRefresh.disabled = busy;
      return;
    }
    if (message.type === 'syncScanResult') {
      onSyncScan(message);
      return;
    }
    if (message.type === 'syncFixResult') {
      onSyncFix(message);
      return;
    }
    if (message.type === 'searchResult') {
      onSearchResult(message);
      return;
    }
    if (message.type === 'searchReset') {
      resetSearchUi();
      return;
    }
    if (message.type === 'chips') {
      showChips(message);
      return;
    }
    if (message.type === 'fixChips') {
      showFixChips(message);
      return;
    }
    if (message.type === 'thread' && typeof message.id === 'string') {
      showThread(message);
      return;
    }
    if (message.type === 'fixBody') {
      showFixBody(message);
      return;
    }
    if (message.type === 'copied') {
      const link = message.kind === 'link';
      showNotice(
        message.ok === true
          ? link
            ? 'Ссылка скопирована'
            : 'ID Report скопирован'
          : link
            ? 'Не удалось скопировать ссылку'
            : 'Не удалось скопировать ID Report',
        message.ok === true ? 'info' : 'error',
      );
      return;
    }
    if (message.type === 'duplicateResult' && typeof message.id === 'string') {
      duplicateBusy.delete(message.id);
      const article = chips
        ? chips.querySelector(':scope > .report[data-id="' + cssEscape(message.id) + '"]')
        : null;
      if (message.ok === true && article) {
        const on = message.value === true;
        article.dataset.duplicate = on ? 'true' : 'false';
        paintDuplicateMark(article, on);
      }
      if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'flagResult' && typeof message.id === 'string') {
      const row = fixesChips
        ? fixesChips.querySelector(':scope > .talk[data-id="' + cssEscape(message.id) + '"]')
        : null;
      const field = message.field === 'release' || message.field === 'thanks' ? message.field : '';
      const button = row && field ? row.querySelector('.release-flag[data-field="' + field + '"]') : null;
      if (button) {
        if (message.ok === true) {
          button.classList.toggle('is-on', message.value === true);
        }
        paintFlag(button, false);
      }
      if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'enabledResult' && typeof message.id === 'string') {
      const row = fixesChips
        ? fixesChips.querySelector(':scope > .talk[data-id="' + cssEscape(message.id) + '"]')
        : null;
      const button = row ? row.querySelector('.release-publish') : null;
      if (button) {
        if (message.ok === true) {
          button.classList.toggle('is-on', message.enabled === true);
        }
        paintPublish(button, false);
      }
      if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'editResult' && typeof message.id === 'string') {
      fixEditBusy = false;
      if (message.ok === true) {
        const edited = takeChips(message.chip ? [message.chip] : []);
        if (edited[0]) {
          replaceFixRow(edited[0]);
        }
        closeFixEdit();
      } else {
        syncFixEdit();
      }
      if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'rewriteResult') {
      finishRewrite(message);
      return;
    }
    if (message.type === 'jiraAuth') {
      jiraBusy = false;
      openJiraAuth(message);
      return;
    }
    if (message.type === 'jiraAuthResult') {
      jiraBusy = false;
      syncJiraAuth();
      if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'jiraEdit') {
      applyJiraEdit(message);
      return;
    }
    if (message.type === 'jiraCreate') {
      jiraBusy = false;
      if (message.ok === true) {
        openJiraCreate(message);
      } else if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'jiraSearch') {
      if (message.ticket !== jiraSearchTicket) {
        return;
      }
      if (message.ok === true) {
        paintJiraHits(takeJiraEpics(message.epics), false);
      } else if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'jiraEpics') {
      jiraSaved = takeJiraEpics(message.epics);
      if (jiraEpic && !jiraSaved.some((epic) => epic.url === jiraEpic.url)) {
        jiraEpic = null;
        paintJiraEpic();
        syncJiraSave();
      }
      if (jiraSearch && !jiraSearch.value.trim() && jiraCreate && !jiraCreate.hidden) {
        paintJiraHits(jiraSaved, true);
      }
      return;
    }
    if (message.type === 'jiraResult') {
      onJiraResult(message);
      return;
    }
    if (message.type === 'jiraNotice') {
      if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'attachFixResult') {
      onAttachFixResult(message);
      return;
    }
    if (message.type === 'sendResult' && message.task === true) {
      onTaskResult(message);
      return;
    }
    if (message.type === 'sendResult') {
      talkBusy = false;
      if (message.accepted === true) {
        clearTalk();
      } else {
        syncTalk();
      }
      if (typeof message.notice === 'string' && message.notice) {
        showNotice(message.notice, 'error');
      }
      return;
    }
    if (message.type === 'threadIdle' && typeof message.id === 'string') {
      const asked = revealOnArrival.has(message.id);
      revealOnArrival.delete(message.id);
      opening.delete(message.id);
      olderReplies.delete(message.id);
      if (asked && typeof message.notice === 'string' && message.notice) {
        showBanner(message.notice);
      }
      syncCollapse();
      const article = channelNode(message.id);
      const more = article ? article.querySelector('.replies > .node.is-load') : null;
      if (more) {
        more.hidden = false;
        const button = more.querySelector('.load-chip');
        if (button) {
          button.disabled = false;
        }
        if (more.parentElement) {
          layoutElbows(more.parentElement);
        }
        updateBar();
      }
      return;
    }
    if (message.type === 'banner') {
      showBanner(typeof message.text === 'string' ? message.text : '');
      return;
    }
    if (message.type === 'idle') {
      loading = false;
      if (!search.bags.pending) {
        clearSkeletons();
      }
      if (!listView.hidden) {
        ensureChannelLoad();
        layoutElbows(chips);
        updateBar();
      }
    }
  });

  vscode.postMessage({ type: 'ready' });
})();
