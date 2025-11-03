// ゲーム設定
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
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

// ゲーム変数
let player;
let cursors;
let dots;
let walls;
let powerPellets;
let enemies;
let score = 0;
let lives = 3;
let scoreText;
let livesText;
let gameOverText;
let winText;
let totalDots = 0;
let dotsCollected = 0;
let isPoweredUp = false;
let powerUpTimer = 0;
let isInvulnerable = false;
let scene;

// レベルマップ (1=壁, 0=通路, 2=ドット, 3=パワーエサ)
const level = [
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

const TILE_SIZE = 40;

function preload() {
    // パーティクル用のテクスチャを作成
    const graphics = this.make.graphics({ x: 0, y: 0, add: false });
    graphics.fillStyle(0xffffff, 1);
    graphics.fillCircle(4, 4, 4);
    graphics.generateTexture('particle', 8, 8);
    graphics.destroy();
}

function create() {
    scene = this;

    // 壁グループの作成
    walls = this.physics.add.staticGroup();

    // ドットグループの作成
    dots = this.physics.add.group();

    // パワーエサグループの作成
    powerPellets = this.physics.add.group();

    // レベルの構築
    for (let y = 0; y < level.length; y++) {
        for (let x = 0; x < level[y].length; x++) {
            const posX = x * TILE_SIZE + TILE_SIZE / 2;
            const posY = y * TILE_SIZE + TILE_SIZE / 2;

            if (level[y][x] === 1) {
                // 壁の作成
                const wall = this.add.rectangle(posX, posY, TILE_SIZE, TILE_SIZE, 0x0000ff);
                this.physics.add.existing(wall, true);
                walls.add(wall);
            } else if (level[y][x] === 2) {
                // ドットの作成
                const dot = this.add.circle(posX, posY, 4, 0xffff00);
                this.physics.add.existing(dot);
                dot.body.setCircle(4);
                dot.body.setAllowGravity(false);
                dots.add(dot);
                totalDots++;
            } else if (level[y][x] === 3) {
                // パワーエサの作成
                const pellet = this.add.circle(posX, posY, 10, 0xff00ff);
                this.physics.add.existing(pellet);
                pellet.body.setCircle(10);
                pellet.body.setAllowGravity(false);
                powerPellets.add(pellet);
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

    // プレイヤーの作成（パックマン風）
    player = this.add.graphics();
    drawPacman(player, 0, 0, 15, 0);
    player.x = TILE_SIZE * 1.5;
    player.y = TILE_SIZE * 1.5;
    this.physics.add.existing(player);
    player.body.setCollideWorldBounds(true);
    player.body.setCircle(15);
    player.body.setOffset(-15, -15); // グラフィックスと物理ボディの位置を合わせる
    player.speed = 200;
    player.direction = 0;

    // 敵キャラクターの作成
    enemies = this.physics.add.group();
    const ghostColors = [0xff0000, 0x00ffff, 0xffb8ff, 0xffb851];
    const ghostPositions = [
        { x: 7, y: 7 },
        { x: 8, y: 7 },
        { x: 7, y: 8 },
        { x: 8, y: 8 }
    ];

    for (let i = 0; i < 4; i++) {
        const ghost = this.add.circle(
            ghostPositions[i].x * TILE_SIZE + TILE_SIZE / 2,
            ghostPositions[i].y * TILE_SIZE + TILE_SIZE / 2,
            12,
            ghostColors[i]
        );
        this.physics.add.existing(ghost);
        ghost.body.setCircle(12);
        ghost.speed = 100;
        ghost.originalColor = ghostColors[i];
        ghost.nextDirection = null;
        enemies.add(ghost);
    }

    // 衝突設定
    this.physics.add.collider(player, walls);
    this.physics.add.collider(enemies, walls);
    this.physics.add.overlap(player, dots, collectDot, null, this);
    this.physics.add.overlap(player, powerPellets, collectPowerPellet, null, this);
    this.physics.add.overlap(player, enemies, hitEnemy, null, this);

    // キーボード入力
    cursors = this.input.keyboard.createCursorKeys();

    // UI テキスト
    scoreText = this.add.text(16, 16, 'スコア: 0', {
        fontSize: '24px',
        fill: '#fff'
    });

    livesText = this.add.text(16, 50, 'ライフ: ' + lives, {
        fontSize: '24px',
        fill: '#fff'
    });

    // ゲームオーバーテキスト（非表示）
    gameOverText = this.add.text(400, 300, 'ゲームオーバー\nクリックで再スタート', {
        fontSize: '48px',
        fill: '#ff0000',
        align: 'center'
    });
    gameOverText.setOrigin(0.5);
    gameOverText.setVisible(false);

    // 勝利テキスト（非表示）
    winText = this.add.text(400, 300, 'クリア！\nおめでとう！\nクリックで再スタート', {
        fontSize: '48px',
        fill: '#00ff00',
        align: 'center'
    });
    winText.setOrigin(0.5);
    winText.setVisible(false);

    // 再スタート用のクリックイベント
    this.input.on('pointerdown', () => {
        if (gameOverText.visible || winText.visible) {
            this.scene.restart();
            resetGame();
        }
    });
}

function update(time, delta) {
    // ゲームオーバー時は操作無効
    if (gameOverText.visible || winText.visible) {
        player.body.setVelocity(0, 0);
        return;
    }

    // パワーアップタイマー
    if (isPoweredUp) {
        powerUpTimer -= delta;
        if (powerUpTimer <= 0) {
            isPoweredUp = false;
            // 敵を通常色に戻す
            enemies.children.entries.forEach(enemy => {
                enemy.setFillStyle(enemy.originalColor);
            });
        }
    }

    // プレイヤーの移動
    player.body.setVelocity(0, 0);
    let newDirection = player.direction;

    if (cursors.left.isDown) {
        player.body.setVelocityX(-player.speed);
        newDirection = Math.PI;
    } else if (cursors.right.isDown) {
        player.body.setVelocityX(player.speed);
        newDirection = 0;
    }

    if (cursors.up.isDown) {
        player.body.setVelocityY(-player.speed);
        newDirection = -Math.PI / 2;
    } else if (cursors.down.isDown) {
        player.body.setVelocityY(player.speed);
        newDirection = Math.PI / 2;
    }

    // 対角移動の速度調整
    if ((cursors.left.isDown || cursors.right.isDown) &&
        (cursors.up.isDown || cursors.down.isDown)) {
        player.body.velocity.normalize().scale(player.speed);
    }

    // パックマンの向きを更新
    if (player.body.velocity.length() > 0) {
        player.direction = newDirection;
        player.clear();
        drawPacman(player, 0, 0, 15, player.direction, time);
    }

    // 敵の移動AI
    enemies.children.entries.forEach(enemy => {
        moveEnemy(enemy);
    });
}

function drawPacman(graphics, x, y, radius, direction, time = 0) {
    const mouthOpen = Math.sin(time / 100) * 0.3 + 0.3;
    graphics.fillStyle(0xffff00, 1);
    graphics.beginPath();
    graphics.arc(x, y, radius, direction + mouthOpen, direction + Math.PI * 2 - mouthOpen);
    graphics.lineTo(x, y);
    graphics.closePath();
    graphics.fillPath();
}

function moveEnemy(enemy) {
    if (!player || !enemy.active) return;

    const directions = [
        { x: 0, y: -1 },  // 上
        { x: 0, y: 1 },   // 下
        { x: -1, y: 0 },  // 左
        { x: 1, y: 0 }    // 右
    ];

    // 現在のタイルに到達したら次の方向を決定
    const tileX = Math.floor(enemy.x / TILE_SIZE);
    const tileY = Math.floor(enemy.y / TILE_SIZE);
    const centerX = tileX * TILE_SIZE + TILE_SIZE / 2;
    const centerY = tileY * TILE_SIZE + TILE_SIZE / 2;

    if (Math.abs(enemy.x - centerX) < 5 && Math.abs(enemy.y - centerY) < 5) {
        // 有効な方向をフィルタリング
        const validDirections = directions.filter(dir => {
            const nextTileX = tileX + dir.x;
            const nextTileY = tileY + dir.y;
            if (nextTileY < 0 || nextTileY >= level.length ||
                nextTileX < 0 || nextTileX >= level[0].length) {
                return false;
            }
            return level[nextTileY][nextTileX] !== 1;
        });

        if (validDirections.length > 0) {
            let chosenDir;
            if (isPoweredUp) {
                // パワーアップ中は逃げる
                const dx = player.x - enemy.x;
                const dy = player.y - enemy.y;
                chosenDir = validDirections.reduce((best, dir) => {
                    const dist = (dir.x * -dx) + (dir.y * -dy);
                    const bestDist = (best.x * -dx) + (best.y * -dy);
                    return dist > bestDist ? dir : best;
                });
            } else {
                // 通常時はプレイヤーを追いかける
                const dx = player.x - enemy.x;
                const dy = player.y - enemy.y;
                chosenDir = validDirections.reduce((best, dir) => {
                    const dist = (dir.x * dx) + (dir.y * dy);
                    const bestDist = (best.x * dx) + (best.y * dy);
                    return dist > bestDist ? dir : best;
                });
            }
            enemy.body.setVelocity(chosenDir.x * enemy.speed, chosenDir.y * enemy.speed);
        }
    }
}

function collectDot(player, dot) {
    // パーティクルエフェクト
    const particles = scene.add.particles(dot.x, dot.y, 'particle', {
        speed: { min: 50, max: 100 },
        scale: { start: 0.5, end: 0 },
        blendMode: 'ADD',
        lifespan: 300,
        gravityY: 0,
        tint: 0xffff00
    });

    scene.time.delayedCall(300, () => particles.destroy());

    dot.destroy();
    score += 10;
    dotsCollected++;
    scoreText.setText('スコア: ' + score);

    // 全ドット収集でクリア
    if (dotsCollected >= totalDots) {
        winText.setVisible(true);
    }
}

function collectPowerPellet(player, pellet) {
    pellet.destroy();
    score += 50;
    scoreText.setText('スコア: ' + score);

    // パワーアップ状態に
    isPoweredUp = true;
    powerUpTimer = 7000; // 7秒間

    // 敵を青色に変更
    enemies.children.entries.forEach(enemy => {
        enemy.setFillStyle(0x0000ff);
    });
}

function hitEnemy(player, enemy) {
    if (isInvulnerable) return;

    if (isPoweredUp) {
        // パワーアップ中は敵を倒せる
        enemy.x = TILE_SIZE * 7.5;
        enemy.y = TILE_SIZE * 7.5;
        score += 200;
        scoreText.setText('スコア: ' + score);
    } else {
        // 通常時はライフが減る
        lives--;
        livesText.setText('ライフ: ' + lives);

        if (lives <= 0) {
            gameOverText.setVisible(true);
        } else {
            // 無敵時間を設定
            isInvulnerable = true;
            player.alpha = 0.5;

            // プレイヤーを初期位置に戻す
            player.x = TILE_SIZE * 1.5;
            player.y = TILE_SIZE * 1.5;

            scene.time.delayedCall(2000, () => {
                isInvulnerable = false;
                player.alpha = 1;
            });
        }
    }
}

function resetGame() {
    score = 0;
    lives = 3;
    dotsCollected = 0;
    totalDots = 0;
    isPoweredUp = false;
    powerUpTimer = 0;
    isInvulnerable = false;
}
