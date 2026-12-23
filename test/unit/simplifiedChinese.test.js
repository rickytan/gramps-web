import {afterEach, describe, expect, it, vi} from 'vitest'
import {render} from 'lit'
import english from '../../lang/en.json'
import simplifiedChinese from '../../lang/zh_CN.json'
import '../../src/dayjs_locales.js'
import '../../src/components/GrampsjsLogin.js'
import {GrampsJs} from '../../src/GrampsJs.js'
import {getFrontendStrings} from '../../src/strings.js'
import {GrampsjsAppStateMixin} from '../../src/mixins/GrampsjsAppStateMixin.js'
import {GrampsjsViewSettingsUser} from '../../src/views/GrampsjsViewSettingsUser.js'
import {prettyTimeDiffTimestamp} from '../../src/util.js'

describe('Simplified Chinese frontend translations', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('provides a nonempty translation for every frontend string', () => {
    const missing = Object.keys(english).filter(
      key =>
        typeof simplifiedChinese[key] !== 'string' ||
        !simplifiedChinese[key].trim()
    )
    expect(missing).toEqual([])
  })

  it('translates every frontend string except the DNA abbreviation', () => {
    const unchanged = Object.keys(english).filter(
      key => simplifiedChinese[key] === english[key]
    )
    expect(unchanged).toEqual(['DNA'])
  })

  it('preserves all substitution placeholders', () => {
    const placeholders = value => value.match(/%(?:\([^)]+\))?[sd]/g) ?? []
    const mismatches = Object.keys(english).filter(
      key =>
        placeholders(english[key]).join() !==
        placeholders(simplifiedChinese[key]).join()
    )
    expect(mismatches).toEqual([])
  })

  it('loads the catalog and formats translated messages', async () => {
    const fetch = vi.fn(async () => ({json: async () => simplifiedChinese}))
    vi.stubGlobal('fetch', fetch)
    const strings = await getFrontendStrings('zh_CN')
    const element = new (GrampsjsAppStateMixin(class {}))()
    element.appState = {i18n: {strings}}

    expect(fetch).toHaveBeenCalledWith('/lang/zh_CN.json')
    expect(element._('Add child')).toBe('添加子女')
    expect(element._('Uploading file %s of %s', 2, 5)).toBe(
      '正在上传第 2 个文件，共 5 个'
    )
    expect(
      element._(
        'Files were found for %s of %s media objects without a file.',
        3,
        5
      )
    ).toBe('已为 3 个媒体对象找到文件，共有 5 个媒体对象缺少文件。')
  })

  it('formats relative dates in Simplified Chinese', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'))

    expect(
      prettyTimeDiffTimestamp(
        Date.parse('2026-01-01T11:00:00Z') / 1000,
        'zh_CN'
      )
    ).toBe('1 小时前')
  })

  it('reports login validation errors in Simplified Chinese', async () => {
    const element = document.createElement('grampsjs-login')
    element.appState = {i18n: {strings: simplifiedChinese, lang: 'zh_CN'}}
    const root = element.createRenderRoot()
    const username = document.createElement('input')
    username.id = 'username'
    root.append(username)
    const onError = vi.fn()
    element.addEventListener('grampsjs:error', onError)

    await element._resetPw()
    expect(onError.mock.calls[0][0].detail.message).toBe('用户名不能为空。')

    await element._submitOIDCLogin('')
    expect(onError.mock.calls[1][0].detail.message).toBe(
      '未指定 OIDC 身份提供商'
    )
  })

  it('renders signed-in settings with frontend and Gramps translations', () => {
    const view = new GrampsjsViewSettingsUser()
    view.appState = {
      i18n: {
        lang: 'zh_CN',
        strings: {...simplifiedChinese, _Save: '保存(_S)', 'Full Name': '全名'},
      },
      settings: {lang: 'zh_CN'},
      treeConfig: {},
    }
    view._userInfo = {name: 'user', full_name: '测试用户', role: 4}
    const container = document.createElement('div')

    render(view.renderContent(), container)

    const headings = [...container.querySelectorAll('h3')].map(el =>
      el.textContent.trim()
    )
    expect(headings).toEqual(
      expect.arrayContaining(['修改用户名', '修改全名', '访问令牌', '选择语言'])
    )
    expect(
      [...container.querySelectorAll('md-outlined-button')]
        .map(el => el.textContent.trim())
        .filter(label => label === '保存')
    ).toHaveLength(2)
    expect(
      container
        .querySelector('grampsjs-collapsible-section')
        .getAttribute('heading')
    ).toBe('账户')
  })

  it('translates known errors without changing arbitrary server messages', () => {
    const app = Object.create(GrampsJs.prototype)
    app.appState = {
      i18n: {strings: simplifiedChinese},
      addNotification: vi.fn(),
    }
    app._showMessage = vi.fn()

    app._handleError({detail: {message: 'Wrong username or password'}})
    expect(app.appState.addNotification).toHaveBeenCalledWith(
      expect.objectContaining({message: '用户名或密码错误'})
    )
    expect(app._showMessage.mock.calls[0][0]).toBe('错误: 用户名或密码错误')
    expect(app._showMessage.mock.calls[0][1].action.label).toBe('详情')

    app._handleError({detail: {message: 'unexpected_error_code'}})
    expect(app._showMessage.mock.calls[1][0]).toBe(
      '错误: unexpected_error_code'
    )

    app._showError('Network error')
    expect(app._showMessage.mock.calls[2][0]).toBe('错误: 网络错误')
  })

  it('translates keyboard shortcuts before backend strings are loaded', () => {
    const app = Object.create(GrampsJs.prototype)
    app.appState = {
      i18n: {strings: simplifiedChinese},
      frontendConfig: {},
      permissions: {canUseChat: false},
    }

    expect(app._renderKeyboardShortcuts().values).toEqual(
      expect.arrayContaining(['编辑', '家谱', '书签', '人物', '媒体对象'])
    )
  })

  it('removes backend accelerator markers in the root interface', () => {
    const app = Object.create(GrampsJs.prototype)
    app.appState = {
      i18n: {strings: {_Bookmarks: '书签(_B)', _Open: '打开（_O）'}},
    }

    expect(app._('_Bookmarks')).toBe('书签')
    expect(app._('_Open')).toBe('打开')
  })
})
