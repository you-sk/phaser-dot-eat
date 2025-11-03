// 定数
const TILE_SIZE = 40;
const LEVEL = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 3, 2, 2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 2, 3, 1],
    [1, 2, 1, 1, 2, 1, 2, 2, 2, 2, 1, 2, 1, 1, 2, 1],
    [1, 2, 1, 2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 1, 2, 1],
    [1, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 1],
    [1, 2, 1, 2, 2, 2, 1, 1, 1, 1, 2, 2, 2, 1, 2, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 1, 2, 1, 1, 2, 1, 0, 0, 1, 2, 1, 1, 2, 1, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 2, 1, 2, 2, 2, 1, 1, 1, 1, 2, 2, 2, 1, 2, 1],
    [1, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 1],
    [1, 2, 1, 1, 2, 2, 2, 1, 1, 2, 2, 2, 1, 1, 2, 1],
    [1, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];

// ハイスコア管理
class ScoreManager {
    static getHighScore() {
        const highScore = localStorage.getItem('pacmanHighScore');
        return highScore ? parseInt(highScore) : 0;
    }

    static setHighScore(score) {
        const currentHigh = ScoreManager.getHighScore();
        if (score > currentHigh) {
            localStorage.setItem('pacmanHighScore', score.toString());
            return true;
        }
        return false;
    }
}

// スタート画面シーン
class StartScene extends Phaser.Scene {
    constructor() {
        super({ key: 'StartScene' });
    }

    create() {
        const centerX = 400;
        const centerY = 300;

        // タイトル
        this.add.text(centerX, centerY - 100, 'ドットイートゲーム', {
            fontSize: '64px',
            fill: '#ffff00',
            fontStyle: 'bold'
        }).setOrigin(0.5);

        // ハイスコア表示
        const highScore = ScoreManager.getHighScore();
        this.add.text(centerX, centerY, `ハイスコア: ${highScore}`, {
            fontSize: '32px',
            fill: '#fff'
        }).setOrigin(0.5);

        // スタート指示
        const startText = this.add.text(centerX, centerY + 80, 'クリックしてスタート', {
            fontSize: '28px',
            fill: '#00ff00'
        }).setOrigin(0.5);

        // 点滅アニメーション
        this.tweens.add({
            targets: startText,
            alpha: 0.3,
            duration: 800,
            yoyo: true,
            repeat: -1
        });

        // 操作説明
        this.add.text(centerX, centerY + 150, '矢印キー: 移動 | スペース: ポーズ', {
            fontSize: '20px',
            fill: '#aaa'
        }).setOrigin(0.5);

        // クリックでゲーム開始
        this.input.on('pointerdown', () => {
            this.scene.start('GameScene');
        });

        // Enterキーでもスタート
        this.input.keyboard.once('keydown-ENTER', () => {
            this.scene.start('GameScene');
        });
    }
}

// ゲームシーン
class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    preload() {
        // パーティクル用のテクスチャを作成
        const graphics = this.make.graphics({ x: 0, y: 0, add: false });
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(4, 4, 4);
        graphics.generateTexture('particle', 8, 8);
        graphics.destroy();
    }

    create() {
        // ゲーム変数の初期化
        this.score = 0;
        this.lives = 3;
        this.totalDots = 0;
        this.dotsCollected = 0;
        this.isPoweredUp = false;
        this.powerUpTimer = 0;
        this.isInvulnerable = false;
        this.isPaused = false;

        // グループの作成
        this.walls = this.physics.add.staticGroup();
        this.dots = this.physics.add.group();
        this.powerPellets = this.physics.add.group();

        // レベルの構築
        for (let y = 0; y < LEVEL.length; y++) {
            for (let x = 0; x < LEVEL[y].length; x++) {
                const posX = x * TILE_SIZE + TILE_SIZE / 2;
                const posY = y * TILE_SIZE + TILE_SIZE / 2;

                if (LEVEL[y][x] === 1) {
                    // 壁の作成
                    const wall = this.add.rectangle(posX, posY, TILE_SIZE, TILE_SIZE, 0x0000ff);
                    this.physics.add.existing(wall, true);
                    this.walls.add(wall);
                } else if (LEVEL[y][x] === 2) {
                    // ドットの作成
                    const dot = this.add.circle(posX, posY, 4, 0xffff00);
                    this.physics.add.existing(dot);
                    dot.body.setCircle(4);
                    dot.body.setAllowGravity(false);
                    this.dots.add(dot);
                    this.totalDots++;
                } else if (LEVEL[y][x] === 3) {
                    // パワーエサの作成
                    const pellet = this.add.circle(posX, posY, 10, 0xff00ff);
                    this.physics.add.existing(pellet);
                    pellet.body.setCircle(10);
                    pellet.body.setAllowGravity(false);
                    this.powerPellets.add(pellet);
                    // パワーエサを点滅させる
                    this.tweens.add({
                        targets: pellet,
                        alpha: 0.3,
                        duration: 400,
                        yoyo: true,
                        repeat: -1
                    });
                }
            }
        }

        // プレイヤーの作成
        this.player = this.add.graphics();
        this.drawPacman(this.player, 0, 0, 15, 0);
        this.player.x = TILE_SIZE * 1.5;
        this.player.y = TILE_SIZE * 1.5;
        this.physics.add.existing(this.player);
        this.player.body.setCollideWorldBounds(true);
        this.player.body.setCircle(15);
        this.player.body.setOffset(-15, -15);
        this.player.speed = 200;
        this.player.direction = 0;

        // 敵キャラクターの作成
        this.enemies = this.physics.add.group();
        const ghostColors = [0xff0000, 0x00ffff, 0xffb8ff, 0xffb851];
        const ghostPositions = [
            { x: 7, y: 7 }, { x: 8, y: 7 },
            { x: 7, y: 8 }, { x: 8, y: 8 }
        ];

        for (let i = 0; i < 4; i++) {
            const ghost = this.add.circle(
                ghostPositions[i].x * TILE_SIZE + TILE_SIZE / 2,
                ghostPositions[i].y * TILE_SIZE + TILE_SIZE / 2,
                12, ghostColors[i]
            );
            this.physics.add.existing(ghost);
            ghost.body.setCircle(12);
            ghost.speed = 100;
            ghost.originalColor = ghostColors[i];
            this.enemies.add(ghost);
        }

        // 衝突設定
        this.physics.add.collider(this.player, this.walls);
        this.physics.add.collider(this.enemies, this.walls);
        this.physics.add.overlap(this.player, this.dots, this.collectDot, null, this);
        this.physics.add.overlap(this.player, this.powerPellets, this.collectPowerPellet, null, this);
        this.physics.add.overlap(this.player, this.enemies, this.hitEnemy, null, this);

        // キーボード入力
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        // UI作成
        this.createUI();
    }

    createUI() {
        // スコア表示
        this.scoreText = this.add.text(16, 16, 'スコア: 0', {
            fontSize: '24px',
            fill: '#fff'
        });

        // ハイスコア表示
        this.highScoreText = this.add.text(400, 16, `ハイスコア: ${ScoreManager.getHighScore()}`, {
            fontSize: '24px',
            fill: '#ffff00'
        }).setOrigin(0.5, 0);

        // ライフアイコン表示
        this.livesIcons = [];
        for (let i = 0; i < this.lives; i++) {
            const icon = this.add.graphics();
            this.drawPacman(icon, 0, 0, 12, 0);
            icon.x = 16 + i * 30;
            icon.y = 560;
            this.livesIcons.push(icon);
        }

        // パワーアップゲージ背景
        this.powerUpGaugeBg = this.add.rectangle(400, 560, 200, 20, 0x333333);
        this.powerUpGaugeBg.setOrigin(0.5);
        this.powerUpGaugeBg.setVisible(false);

        // パワーアップゲージ
        this.powerUpGauge = this.add.rectangle(400, 560, 200, 20, 0xff00ff);
        this.powerUpGauge.setOrigin(0.5);
        this.powerUpGauge.setVisible(false);

        // ゲームオーバーテキスト
        this.gameOverText = this.add.text(400, 300, 'ゲームオーバー\nクリックでタイトルへ', {
            fontSize: '48px',
            fill: '#ff0000',
            align: 'center'
        }).setOrigin(0.5).setVisible(false);

        // 勝利テキスト
        this.winText = this.add.text(400, 300, 'クリア！\nおめでとう！\nクリックでタイトルへ', {
            fontSize: '48px',
            fill: '#00ff00',
            align: 'center'
        }).setOrigin(0.5).setVisible(false);

        // ポーズテキスト
        this.pauseText = this.add.text(400, 300, 'ポーズ中\nスペースで再開', {
            fontSize: '48px',
            fill: '#ffffff',
            align: 'center'
        }).setOrigin(0.5).setVisible(false);

        // クリックでタイトルへ戻る
        this.input.on('pointerdown', () => {
            if (this.gameOverText.visible || this.winText.visible) {
                this.scene.start('StartScene');
            }
        });
    }

    update(time, delta) {
        // ポーズ処理
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
            if (!this.gameOverText.visible && !this.winText.visible) {
                this.isPaused = !this.isPaused;
                this.pauseText.setVisible(this.isPaused);
            }
        }

        // ポーズ中またはゲーム終了時は処理しない
        if (this.isPaused || this.gameOverText.visible || this.winText.visible) {
            this.player.body.setVelocity(0, 0);
            return;
        }

        // パワーアップタイマー
        if (this.isPoweredUp) {
            this.powerUpTimer -= delta;
            const progress = Math.max(0, this.powerUpTimer / 7000);
            this.powerUpGauge.scaleX = progress;

            if (this.powerUpTimer <= 0) {
                this.isPoweredUp = false;
                this.powerUpGauge.setVisible(false);
                this.powerUpGaugeBg.setVisible(false);
                // 敵を通常色に戻す
                this.enemies.children.entries.forEach(enemy => {
                    enemy.setFillStyle(enemy.originalColor);
                });
            }
        }

        // プレイヤーの移動
        this.player.body.setVelocity(0, 0);
        let newDirection = this.player.direction;

        if (this.cursors.left.isDown) {
            this.player.body.setVelocityX(-this.player.speed);
            newDirection = Math.PI;
        } else if (this.cursors.right.isDown) {
            this.player.body.setVelocityX(this.player.speed);
            newDirection = 0;
        }

        if (this.cursors.up.isDown) {
            this.player.body.setVelocityY(-this.player.speed);
            newDirection = -Math.PI / 2;
        } else if (this.cursors.down.isDown) {
            this.player.body.setVelocityY(this.player.speed);
            newDirection = Math.PI / 2;
        }

        // 対角移動の速度調整
        if ((this.cursors.left.isDown || this.cursors.right.isDown) &&
            (this.cursors.up.isDown || this.cursors.down.isDown)) {
            this.player.body.velocity.normalize().scale(this.player.speed);
        }

        // パックマンの向きを更新
        if (this.player.body.velocity.length() > 0) {
            this.player.direction = newDirection;
            this.player.clear();
            this.drawPacman(this.player, 0, 0, 15, this.player.direction, time);
        }

        // 敵の移動AI
        this.enemies.children.entries.forEach(enemy => {
            this.moveEnemy(enemy);
        });
    }

    drawPacman(graphics, x, y, radius, direction, time = 0) {
        const mouthOpen = Math.sin(time / 100) * 0.3 + 0.3;
        graphics.fillStyle(0xffff00, 1);
        graphics.beginPath();
        graphics.arc(x, y, radius, direction + mouthOpen, direction + Math.PI * 2 - mouthOpen);
        graphics.lineTo(x, y);
        graphics.closePath();
        graphics.fillPath();
    }

    moveEnemy(enemy) {
        if (!this.player || !enemy.active) return;

        const directions = [
            { x: 0, y: -1 }, { x: 0, y: 1 },
            { x: -1, y: 0 }, { x: 1, y: 0 }
        ];

        const tileX = Math.floor(enemy.x / TILE_SIZE);
        const tileY = Math.floor(enemy.y / TILE_SIZE);
        const centerX = tileX * TILE_SIZE + TILE_SIZE / 2;
        const centerY = tileY * TILE_SIZE + TILE_SIZE / 2;

        if (Math.abs(enemy.x - centerX) < 5 && Math.abs(enemy.y - centerY) < 5) {
            const validDirections = directions.filter(dir => {
                const nextTileX = tileX + dir.x;
                const nextTileY = tileY + dir.y;
                if (nextTileY < 0 || nextTileY >= LEVEL.length ||
                    nextTileX < 0 || nextTileX >= LEVEL[0].length) {
                    return false;
                }
                return LEVEL[nextTileY][nextTileX] !== 1;
            });

            if (validDirections.length > 0) {
                const dx = this.player.x - enemy.x;
                const dy = this.player.y - enemy.y;
                const chosenDir = validDirections.reduce((best, dir) => {
                    const factor = this.isPoweredUp ? -1 : 1;
                    const dist = (dir.x * dx + dir.y * dy) * factor;
                    const bestDist = (best.x * dx + best.y * dy) * factor;
                    return dist > bestDist ? dir : best;
                });
                enemy.body.setVelocity(chosenDir.x * enemy.speed, chosenDir.y * enemy.speed);
            }
        }
    }

    collectDot(player, dot) {
        // パーティクルエフェクト
        const particles = this.add.particles(dot.x, dot.y, 'particle', {
            speed: { min: 50, max: 100 },
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            lifespan: 300,
            gravityY: 0,
            tint: 0xffff00
        });

        this.time.delayedCall(300, () => particles.destroy());

        dot.destroy();
        this.score += 10;
        this.dotsCollected++;
        this.scoreText.setText('スコア: ' + this.score);

        // ハイスコア更新チェック
        if (this.score > ScoreManager.getHighScore()) {
            this.highScoreText.setText('ハイスコア: ' + this.score);
        }

        // 全ドット収集でクリア
        if (this.dotsCollected >= this.totalDots) {
            ScoreManager.setHighScore(this.score);
            this.winText.setVisible(true);
        }
    }

    collectPowerPellet(player, pellet) {
        pellet.destroy();
        this.score += 50;
        this.scoreText.setText('スコア: ' + this.score);

        // ハイスコア更新チェック
        if (this.score > ScoreManager.getHighScore()) {
            this.highScoreText.setText('ハイスコア: ' + this.score);
        }

        // パワーアップ状態に
        this.isPoweredUp = true;
        this.powerUpTimer = 7000;
        this.powerUpGauge.setVisible(true);
        this.powerUpGaugeBg.setVisible(true);

        // 敵を青色に変更
        this.enemies.children.entries.forEach(enemy => {
            enemy.setFillStyle(0x0000ff);
        });
    }

    hitEnemy(player, enemy) {
        if (this.isInvulnerable) return;

        if (this.isPoweredUp) {
            // パワーアップ中は敵を倒せる
            enemy.x = TILE_SIZE * 7.5;
            enemy.y = TILE_SIZE * 7.5;
            this.score += 200;
            this.scoreText.setText('スコア: ' + this.score);

            // ハイスコア更新チェック
            if (this.score > ScoreManager.getHighScore()) {
                this.highScoreText.setText('ハイスコア: ' + this.score);
            }
        } else {
            // 通常時はライフが減る
            this.lives--;

            // ライフアイコンを削除
            if (this.livesIcons.length > 0) {
                const icon = this.livesIcons.pop();
                icon.destroy();
            }

            if (this.lives <= 0) {
                ScoreManager.setHighScore(this.score);
                this.gameOverText.setVisible(true);
            } else {
                // 無敵時間を設定
                this.isInvulnerable = true;
                this.player.alpha = 0.5;

                // プレイヤーを初期位置に戻す
                this.player.x = TILE_SIZE * 1.5;
                this.player.y = TILE_SIZE * 1.5;

                this.time.delayedCall(2000, () => {
                    this.isInvulnerable = false;
                    this.player.alpha = 1;
                });
            }
        }
    }
}

// ゲーム設定（クラス定義の後に配置）
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#000',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [StartScene, GameScene]
};

const game = new Phaser.Game(config);
