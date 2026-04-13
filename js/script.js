    (function(){
        "use strict";

        // ---------- 唱名映射 ----------
        let currentSeventh = localStorage.getItem('seventh-name') || 'si';
        let NUM_TO_SOLFA = {
            1: 'do', 2: 're', 3: 'mi', 4: 'fa', 5: 'sol', 6: 'la', 7: currentSeventh
        };
        let SOLFA_TO_NUM = {
            'do': 1, 're': 2, 'mi': 3, 'fa': 4, 'sol': 5, 'la': 6
        };
        SOLFA_TO_NUM[currentSeventh] = 7;
        let ALL_SOLFA = ['do', 're', 'mi', 'fa', 'sol', 'la', currentSeventh];

        // 切换 si/ti 回调
        const siTiToggle = document.getElementById('siTiToggle');
        siTiToggle.textContent = `7 = ${currentSeventh}`; // 初始化状态文字
        
        const toast = document.getElementById('toast');
        let toastTimeout;

        function showToast(msg) {
            toast.textContent = msg;
            toast.classList.add('show');
            clearTimeout(toastTimeout);
            toastTimeout = setTimeout(() => {
                toast.classList.remove('show');
            }, 2000);
        }

        siTiToggle.addEventListener('click', () => {
            currentSeventh = currentSeventh === 'si' ? 'ti' : 'si';
            
            // 更新映射
            NUM_TO_SOLFA[7] = currentSeventh;
            delete SOLFA_TO_NUM['si'];
            delete SOLFA_TO_NUM['ti'];
            SOLFA_TO_NUM[currentSeventh] = 7;
            ALL_SOLFA[6] = currentSeventh;
            
            localStorage.setItem('seventh-name', currentSeventh);
            siTiToggle.textContent = `7 = ${currentSeventh}`; // 更新文字
            
            // 显示弹窗提示状态
            showToast(`已设置 7 = ${currentSeventh}`);

            // 如果正在答题中，则重新生成以匹配新唱名
            if (quizPanel.style.display !== 'none' && currentQuestions.length > 0) {
                regenerateQuiz();
            }
        });

        // DOM 元素
        const homePanel = document.getElementById('homePanel');
        const quizPanel = document.getElementById('quizPanel');
        const questionCountInput = document.getElementById('questionCount');
        const groupSeparatorInput = document.getElementById('groupSeparator');
        const numToSolfaBtn = document.getElementById('numToSolfaBtn');
        const solfaToNumBtn = document.getElementById('solfaToNumBtn');
        const quizModeTitle = document.getElementById('quizModeTitle');
        const quizCountLabel = document.getElementById('quizCountLabel');
        const questionsContainer = document.getElementById('questionsContainer');
        const submitQuizBtn = document.getElementById('submitQuizBtn');
        const regenerateBtn = document.getElementById('regenerateBtn');
        const backHomeBtn = document.getElementById('backHomeBtn');
        const scoreDisplay = document.getElementById('scoreDisplay');

        // 状态变量
        let currentMode = 'numToSolfa';        // 'numToSolfa' 或 'solfaToNum'
        let currentQuestions = [];              // 存储题目对象 { type, questionText, correctAnswer }
        let currentCount = 20;                 // 题目数量
        let currentSeparator = 5;              // 分隔数量

        // ---------- 主题与色彩 ----------
        const paletteBtn = document.getElementById('paletteBtn');
        const themePopover = document.getElementById('themePopover');
        const bgPicker = document.getElementById('bgPicker');
        const themePicker = document.getElementById('themePicker');
        const resetThemeBtn = document.getElementById('resetThemeBtn');
        const presetDots = document.querySelectorAll('.preset-dot');
        const rootElements = document.documentElement;

        const DEFAULT_BG = '#f9f7f3';
        const DEFAULT_UI = '#dccbbc';

        // Toggle popover
        paletteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            themePopover.classList.toggle('show');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.theme-settings')) {
                themePopover.classList.remove('show');
            }
        });
        
        function getLuminance(r, g, b) {
            const a = [r, g, b].map(function (v) {
                v /= 255;
                return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
            });
            return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
        }
        
        function hexToRgb(hex) {
            const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? [
                parseInt(result[1], 16),
                parseInt(result[2], 16),
                parseInt(result[3], 16)
            ] : [0,0,0];
        }

        function applyThemeColor(colorHex) {
            rootElements.style.setProperty('--ui-base', colorHex);
            themePicker.value = colorHex;
            localStorage.setItem('custom-theme-color', colorHex);
            
            const [r, g, b] = hexToRgb(colorHex);
            const luma = getLuminance(r, g, b);
            if (luma < 0.4) {
                rootElements.style.setProperty('--theme-text', '#ffffff');
            } else {
                rootElements.style.setProperty('--theme-text', '#1f1814');
            }
        }

        function applyBgColor(colorHex) {
            rootElements.style.setProperty('--bg-base', colorHex);
            bgPicker.value = colorHex;
            localStorage.setItem('custom-bg-color', colorHex);
        }

        // Init
        const savedColor = localStorage.getItem('custom-theme-color');
        if (savedColor) applyThemeColor(savedColor); else applyThemeColor(DEFAULT_UI);
        
        const savedBg = localStorage.getItem('custom-bg-color');
        if (savedBg) applyBgColor(savedBg); else applyBgColor(DEFAULT_BG);

        let activeSlot = null;

        presetDots.forEach((dot) => {
            const slotId = dot.dataset.slot;
            const savedSlot = localStorage.getItem(`preset-slot-${slotId}`);
            if (savedSlot) {
                try {
                    const parsed = JSON.parse(savedSlot);
                    dot.style.setProperty('--bg', parsed.bg);
                    dot.style.setProperty('--ui', parsed.ui);
                } catch(e) {}
            }
            
            dot.addEventListener('click', () => {
                activeSlot = dot;
                presetDots.forEach(d => d.classList.remove('active'));
                dot.classList.add('active');
                
                const bg = dot.style.getPropertyValue('--bg').trim();
                const ui = dot.style.getPropertyValue('--ui').trim();
                applyBgColor(bg);
                applyThemeColor(ui);
            });
        });

        function saveActiveSlot() {
            if (activeSlot) {
                const bg = bgPicker.value;
                const ui = themePicker.value;
                activeSlot.style.setProperty('--bg', bg);
                activeSlot.style.setProperty('--ui', ui);
                
                const slotId = activeSlot.dataset.slot;
                localStorage.setItem(`preset-slot-${slotId}`, JSON.stringify({ bg, ui }));
            }
        }

        bgPicker.addEventListener('input', (e) => {
            applyBgColor(e.target.value);
            saveActiveSlot();
        });

        themePicker.addEventListener('input', (e) => {
            applyThemeColor(e.target.value);
            saveActiveSlot();
        });

        // Reset
        resetThemeBtn.addEventListener('click', () => {
            applyBgColor(DEFAULT_BG);
            applyThemeColor(DEFAULT_UI);
            localStorage.removeItem('custom-bg-color');
            localStorage.removeItem('custom-theme-color');
            for(let i=1; i<=5; i++) {
                localStorage.removeItem(`preset-slot-${i}`);
            }
            activeSlot = null;
            presetDots.forEach(d => d.classList.remove('active'));
            // 刷新页面重置预设点的初始颜色
            setTimeout(() => location.reload(), 150);
        });

        // ---------- 辅助函数 ----------
        function normalizeSolfaInput(str) {
            return str.trim().toLowerCase();
        }

        function normalizeNumberInput(str) {
            return str.trim();
        }

        // 判断唱名答案是否正确 (忽略大小写/空格)
        function isSolfaCorrect(userAnswer, correctSolfa) {
            const normalized = normalizeSolfaInput(userAnswer);
            if (correctSolfa === 'sol' && normalized === 'so') return true;
            return normalized === correctSolfa;
        }

        // 判断数字答案是否正确 (字符串比较，去除首尾空格)
        function isNumberCorrect(userAnswer, correctNumStr) {
            const normalized = normalizeNumberInput(userAnswer);
            return normalized === correctNumStr;
        }

        // ---------- 生成题目 ----------
        function generateQuestions(mode, count) {
            const questions = [];
            let lastRandomNum = null;
            let lastRandomIndex = null;
            for (let i = 0; i < count; i++) {
                if (mode === 'numToSolfa') {
                    let randomNum;
                    do {
                        randomNum = Math.floor(Math.random() * 7) + 1; // 1-7
                    } while (randomNum === lastRandomNum);
                    lastRandomNum = randomNum;
                    
                    const correctSolfa = NUM_TO_SOLFA[randomNum];
                    questions.push({
                        type: 'numToSolfa',
                        questionText: `数字: ${randomNum}`,
                        correctAnswer: correctSolfa,      // 唱名字符串
                        rawQuestion: randomNum
                    });
                } else { // solfaToNum
                    let randomIndex;
                    do {
                        randomIndex = Math.floor(Math.random() * 7);
                    } while (randomIndex === lastRandomIndex);
                    lastRandomIndex = randomIndex;
                    
                    const solfa = ALL_SOLFA[randomIndex];
                    const correctNum = SOLFA_TO_NUM[solfa];
                    questions.push({
                        type: 'solfaToNum',
                        questionText: `唱名: ${solfa}`,
                        correctAnswer: String(correctNum),  // 数字字符串 "1"~"7"
                        rawQuestion: solfa
                    });
                }
            }
            return questions;
        }

        // ---------- 渲染题目到DOM ----------
        function renderQuestions(questions) {
            questionsContainer.innerHTML = '';
            const resultDetail = document.getElementById('resultDetail');
            if(resultDetail) { resultDetail.style.display = 'none'; resultDetail.innerHTML = ''; }
            
            if (!questions.length) return;

            // 生成题干内容，根据设置每几个加一个空格和逗号
            const qTexts = questions.map(q => q.rawQuestion);
            let questionDisplay = "";
            for(let i = 0; i < qTexts.length; i++) {
                questionDisplay += qTexts[i];
                if ((i + 1) % currentSeparator === 0 && i !== qTexts.length - 1) {
                    questionDisplay += "， "; // 中文逗号，也可以用其他分隔符
                } else if (i !== qTexts.length - 1) {
                    questionDisplay += " ";
                }
            }

            // 题干块
            const qBlock = document.createElement('div');
            qBlock.className = 'question-text-block';
            qBlock.textContent = questionDisplay;
            
            // 答题输入框
            const inputArea = document.createElement('textarea');
            inputArea.id = 'singleAnswerBox';
            inputArea.className = 'single-answer-input';
            if (questions[0].type === 'numToSolfa') {
                inputArea.placeholder = `在这里输入你的所有答案，使用空格、逗号等符号隔开。\n例如：do re mi...`;
            } else {
                inputArea.placeholder = `在这里输入你的所有答案，连续输入或者用符号隔开。\n例如：123 或 1 2 3...`;
            }
            inputArea.autocomplete = 'off';
            inputArea.spellcheck = false;

            questionsContainer.appendChild(qBlock);
            
            // 稍作延迟以保证渲染完毕后获取焦点
            setTimeout(() => {
                inputArea.focus();
            }, 50);
            questionsContainer.appendChild(inputArea);
        }

        // 清空所有结果指示器 & 得分
        function clearResults() {
            const resultDetail = document.getElementById('resultDetail');
            if(resultDetail) {
                resultDetail.style.display = 'none';
                resultDetail.innerHTML = '';
            }
            scoreDisplay.style.display = 'none';
            scoreDisplay.textContent = '';
        }

        // 更新标题和题数标签
        function updateQuizHeader(mode, count) {
            if (mode === 'numToSolfa') {
                quizModeTitle.textContent = '数字 → 唱名';
            } else {
                quizModeTitle.textContent = '唱名 → 数字';
            }
            quizCountLabel.textContent = `共 ${count} 题`;
        }

        // ---------- 开始做题 (由主页按钮触发) ----------
        function startQuiz(mode) {
            // 读取数量
            let count = parseInt(questionCountInput.value, 10);
            if (isNaN(count) || count < 1) count = 1;
            if (count > 100) count = 100;
            questionCountInput.value = count;   // 回写修正
            currentCount = count;
            
            // 读取间隔设置
            let sep = parseInt(groupSeparatorInput.value, 10);
            if (isNaN(sep) || sep < 1) sep = 1;
            if (sep > 100) sep = 100;
            groupSeparatorInput.value = sep; // 回写修正
            currentSeparator = sep;

            currentMode = mode;

            // 生成题目
            currentQuestions = generateQuestions(mode, count);
            
            // 更新界面
            updateQuizHeader(mode, count);
            renderQuestions(currentQuestions);
            clearResults();
            
            // 切换面板
            homePanel.style.display = 'none';
            quizPanel.style.display = 'block';
        }

        // ---------- 重新生成 (保持当前模式和数量) ----------
        function regenerateQuiz() {
            currentQuestions = generateQuestions(currentMode, currentCount);
            renderQuestions(currentQuestions);
            clearResults();
            updateQuizHeader(currentMode, currentCount);
        }

        // ---------- 提交评分 ----------
        function gradeQuiz() {
            if (!currentQuestions.length) return;

            const inputArea = document.getElementById('singleAnswerBox');
            if (!inputArea) return;
            
            const rawInput = inputArea.value;
            let userAnswers = [];
            
            // 校验非法字符并转换答案
            if (currentMode === 'solfaToNum') {
                // 如果用户不小心输入了字母
                if (/[a-zA-Z]/.test(rawInput)) {
                    showToast("请输入数字，不要输入字母");
                    return;
                }
                const matches = rawInput.match(/\d/g);
                userAnswers = matches ? matches : [];
            } else {
                // 如果用户不小心输入了数字
                if (/\d/.test(rawInput)) {
                    showToast("请输入唱名，不要输入数字");
                    return;
                }
                userAnswers = rawInput.split(/[^a-zA-Z]+/).filter(Boolean);
            }
            
            const total = currentQuestions.length;
            let correctCount = 0;

            const resultDetail = document.getElementById('resultDetail');
            resultDetail.innerHTML = '';
            resultDetail.style.display = 'block';

            // 遍历每一题
            for (let i = 0; i < total; i++) {
                const question = currentQuestions[i];
                const userAnswer = userAnswers[i] || ''; // 若用户没有输入足够的答案则视为空

                let isCorrect = false;
                if (userAnswer) {
                    if (question.type === 'numToSolfa') {
                        isCorrect = isSolfaCorrect(userAnswer, question.correctAnswer);
                    } else {
                        isCorrect = isNumberCorrect(userAnswer, question.correctAnswer);
                    }
                }

                // 渲染单独的结果小块
                const itemDiv = document.createElement('div');
                
                if (isCorrect) {
                    correctCount++;
                    itemDiv.className = 'result-item correct';
                    itemDiv.innerHTML = `<strong>${i + 1}.</strong> ${userAnswer} <span style="font-size:0.9em;margin-left:4px;">✔️</span>`;
                } else if (!userAnswer) {
                    itemDiv.className = 'result-item missing';
                    itemDiv.innerHTML = `<strong>${i + 1}.</strong> <em>缺失</em> <span style="font-size:0.9em;margin-left:4px;">(应为 ${question.correctAnswer})</span>`;
                } else {
                    itemDiv.className = 'result-item wrong';
                    itemDiv.innerHTML = `<strong>${i + 1}.</strong> <del>${userAnswer}</del> <span style="font-size:0.9em;margin-left:4px;">(应为 ${question.correctAnswer})</span>`;
                }
                
                resultDetail.appendChild(itemDiv);
            }

            // 显示总分
            const percentage = Math.round((correctCount / total) * 100);
            scoreDisplay.style.display = 'block';
            scoreDisplay.textContent = `🎯 得分: ${correctCount} / ${total}  (正确率 ${percentage}%)`;
        }

        // ---------- 返回主页 ----------
        function backToHome() {
            // 切换显示
            homePanel.style.display = 'flex';   // home-panel 是 flex
            quizPanel.style.display = 'none';
            // 不清除题目数据，但下次开始会覆盖
        }

        // ---------- 事件绑定 ----------
        // 主页：数字转唱名
        numToSolfaBtn.addEventListener('click', () => {
            startQuiz('numToSolfa');
        });

        // 主页：唱名转数字
        solfaToNumBtn.addEventListener('click', () => {
            startQuiz('solfaToNum');
        });

        // 提交按钮
        submitQuizBtn.addEventListener('click', () => {
            if (!currentQuestions.length) {
                alert('还没有题目，请先开始练习');
                return;
            }
            gradeQuiz();
        });

        // 重新生成
        regenerateBtn.addEventListener('click', () => {
            if (!currentQuestions.length) {
                // 如果意外没有题目，就按当前模式生成
                currentCount = parseInt(questionCountInput.value, 10) || 20;
                currentQuestions = generateQuestions(currentMode, currentCount);
            } else {
                regenerateQuiz();
            }
        });

        // 返回主页
        backHomeBtn.addEventListener('click', backToHome);

        // 额外优化：数字选择器改变时，如果已经在做题界面不会影响已生成的题目，
        // 但返回主页重新开始会用新数值。符合预期。
        // 另外，回车提交快捷（可选）
        questionsContainer.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.target.classList.contains('answer-input')) {
                // 防止意外提交整个表单
                e.preventDefault();
                // 可以触发提交，但为了避免干扰，不强制
                // 用户可以点击提交。这里仅阻止默认行为
            }
        });

        // 初始化显示：主页显示，答题面板隐藏
        homePanel.style.display = 'flex';
        quizPanel.style.display = 'none';

        // 当页面加载完成，若用户直接点提交没题目，友好处理
        // 确保数量默认显示20
        questionCountInput.value = 20;

        // 附加：如果在答题界面通过浏览器返回等，保持状态没问题。
        // 完美支持移动端触碰。
    })();
