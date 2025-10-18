let game;

const gameOptions = {
    birdGravity: 600,
    birdJump: -250,
    pipeSpeed: 200,
    pipeGap: 120,
    powerupDuration: 5000,
    shootCooldown: 300,
    projectileSpeed: 400,
    enemySpeed: 150
}

window.onload = function() {
    let gameConfig = {
        type: Phaser.AUTO,
        backgroundColor: "#87CEEB",
        scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
            width: 800,
            height: 800,
        },
        pixelArt: true,
        physics: {
            default: "arcade",
            arcade: {
                gravity: {
                    y: 0
                }
            }
        },
        scene: PlayGame
    }

    game = new Phaser.Game(gameConfig)
    window.focus();
}

class PlayGame extends Phaser.Scene {

    constructor() {
        super("PlayGame")
        this.score = 0;
        this.gameOver = false;
        this.invincible = false;
        this.invincibilityTimer = null;
        this.canShoot = true;
        this.lastShotTime = 0;
    }

    preload() {
        this.load.image('bird', 'assets/bird.png');
        this.load.image('pipe', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
    }

    create() {
        this.bird = this.physics.add.sprite(200, 400, "bird")
        this.bird.setScale(0.05)
        this.bird.body.gravity.y = gameOptions.birdGravity

        this.pipesGroup = this.physics.add.group({})
        
        this.powerupsGroup = this.physics.add.group({})
        
        this.projectilesGroup = this.physics.add.group({})
        
        this.enemiesGroup = this.physics.add.group({})
        
        this.scoreZonesGroup = this.physics.add.group({})
        
        this.physics.add.collider(this.bird, this.pipesGroup, this.hitPipe, null, this)
        this.physics.add.overlap(this.bird, this.powerupsGroup, this.collectPowerup, null, this)
        this.physics.add.overlap(this.bird, this.enemiesGroup, this.hitEnemy, null, this)
        this.physics.add.overlap(this.bird, this.scoreZonesGroup, this.scorePoint, null, this)
        this.physics.add.overlap(this.projectilesGroup, this.enemiesGroup, this.projectileHitEnemy, null, this)
        this.physics.add.overlap(this.projectilesGroup, this.pipesGroup, this.projectileHitPipe, null, this)

        this.scoreText = this.add.text(400, 50, "0", {fontSize: "32px", fill: "#000000"})
        this.scoreText.setOrigin(0.5)

        this.invincibilityText = this.add.text(400, 100, "INVINCIBILITY!", {
            fontSize: "48px",
            fill: "#ffff00",
            stroke: "#000000",
            strokeThickness: 4,
            fontStyle: "bold"
        })
        this.invincibilityText.setOrigin(0.5)
        this.invincibilityText.setVisible(false)

        this.invincibilityBarBg = this.add.graphics()
        this.invincibilityBarBg.fillStyle(0x333333)
        this.invincibilityBarBg.fillRect(250, 150, 300, 20)
        this.invincibilityBarBg.setVisible(false)

        this.invincibilityBarFill = this.add.graphics()
        this.invincibilityBarFill.setVisible(false)

        this.gameOverText = this.add.text(400, 400, "Game Over\nPress R or SPACE to restart", {
            fontSize: "24px",
            fill: "#000000",
            align: "center"
        })
        this.gameOverText.setOrigin(0.5)
        this.gameOverText.setVisible(false)

        this.instructionsText = this.add.text(400, 750, "SPACE/UP: Jump | X: Shoot", {
            fontSize: "16px",
            fill: "#000000",
            align: "center"
        })
        this.instructionsText.setOrigin(0.5)

        this.cursors = this.input.keyboard.createCursorKeys()
        this.spaceKey = this.input.keyboard.addKey('SPACE')
        this.restartKey = this.input.keyboard.addKey('R')
        this.shootKey = this.input.keyboard.addKey('X')
        
        this.input.on('pointerdown', this.flap, this)
        this.input.keyboard.on('keydown-X', this.shoot, this)

        this.pipeTimer = this.time.addEvent({
            delay: 2000,
            callback: this.spawnPipes,
            callbackScope: this,
            loop: true
        })

        this.enemyTimer = this.time.addEvent({
            delay: 3000,
            callback: this.spawnEnemy,
            callbackScope: this,
            loop: true
        })

        this.spawnPipes()
    }

    spawnPipes() {
        if(this.gameOver) return

        if(Phaser.Math.Between(1, 100) <= 25) {
            this.spawnTwoGapPipe()
        } else {
            this.spawnSingleGapPipe()
        }
    }

    spawnTwoGapPipe() {
        const firstGapY = Phaser.Math.Between(150, 400)
        const secondGapY = Phaser.Math.Between(450, 650)
        const smallGap = gameOptions.pipeGap * 0.6
        const bigGap = gameOptions.pipeGap
        
        this.createPipe(850, firstGapY / 2, firstGapY)
        this.createPipe(850, firstGapY + smallGap + (secondGapY - firstGapY - smallGap) / 2, secondGapY - firstGapY - smallGap)
        this.createPipe(850, secondGapY + bigGap + (game.config.height - secondGapY - bigGap) / 2, game.config.height - secondGapY - bigGap)
        
        const smallGapY = firstGapY + smallGap / 2
        this.createScoreZone(850, smallGapY, smallGap)
        
        const bigGapY = secondGapY + bigGap / 2
        this.createScoreZone(850, bigGapY, bigGap)
        
        this.createPowerup(850, smallGapY)
    }

    spawnSingleGapPipe() {
        const gapY = Phaser.Math.Between(150, 650)
        const gapSize = gameOptions.pipeGap
        
        this.createPipe(850, gapY / 2, gapY)
        this.createPipe(850, gapY + gapSize + (game.config.height - gapY - gapSize) / 2, game.config.height - gapY - gapSize)
        
        this.createScoreZone(850, gapY + gapSize / 2, gapSize)
    }

    createPipe(x, y, height) {
        const pipe = this.pipesGroup.create(x, y, "pipe")
        pipe.setDisplaySize(60, height)
        pipe.setTint(0x00ff00)
        pipe.body.setImmovable(true)
        pipe.body.setVelocityX(-gameOptions.pipeSpeed)
    }

    createScoreZone(x, y, height) {
        const zone = this.scoreZonesGroup.create(x, y, "pipe")
        zone.setDisplaySize(10, height)
        zone.setAlpha(0)
        zone.body.setImmovable(true)
        zone.body.setVelocityX(-gameOptions.pipeSpeed)
    }

    createPowerup(x, y) {
        const powerup = this.powerupsGroup.create(x, y, "pipe")
        powerup.setDisplaySize(30, 30)
        powerup.setTint(0xffff00)
        powerup.body.setImmovable(true)
        powerup.body.setVelocityX(-gameOptions.pipeSpeed)
        
        this.tweens.add({
            targets: powerup,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 500,
            yoyo: true,
            repeat: -1
        })
    }

    flap() {
        if(this.gameOver) return
        
        this.bird.body.setVelocityY(gameOptions.birdJump)
    }

    shoot() {
        if(this.gameOver) return
        if(!this.canShoot) return
        
        const currentTime = this.time.now
        if(currentTime - this.lastShotTime < gameOptions.shootCooldown) return
        
        const projectile = this.projectilesGroup.create(this.bird.x + 30, this.bird.y, "pipe")
        projectile.setDisplaySize(15, 8)
        projectile.setTint(0xff0000)
        projectile.body.setVelocityX(gameOptions.projectileSpeed)
        
        this.lastShotTime = currentTime
        
        this.time.delayedCall(3000, () => {
            if(projectile.active) {
                projectile.destroy()
            }
        })
    }

    spawnEnemy() {
        if(this.gameOver) return
        
        const enemyY = Phaser.Math.Between(100, 700)
        
        const enemy = this.enemiesGroup.create(850, enemyY, "pipe")
        enemy.setDisplaySize(40, 40)
        enemy.setTint(0xff0000)  // Red enemy
        enemy.body.setVelocityX(-gameOptions.enemySpeed)
        enemy.body.setImmovable(true)
        
        const pattern = Phaser.Math.Between(0, 1)
        if(pattern === 0) {
            this.tweens.add({
                targets: enemy,
                y: enemy.y + 100,
                duration: 1000,
                yoyo: true,
                repeat: -1
            })
        } else {
            this.tweens.add({
                targets: enemy,
                y: enemy.y - 100,
                duration: 1000,
                yoyo: true,
                repeat: -1
            })
        }
    }

    scorePoint(bird, zone) {
        zone.disableBody(true, true)
        this.score += 1
        this.scoreText.setText(this.score)
    }

    collectPowerup(bird, powerup) {
        powerup.destroy()
        
        this.invincible = true
        
        this.invincibilityText.setVisible(true)
        this.invincibilityBarBg.setVisible(true)
        this.invincibilityBarFill.setVisible(true)
        
        if(this.invincibilityTimer) {
            this.invincibilityTimer.destroy()
        }
        
        this.invincibilityStartTime = this.time.now
        this.invincibilityEndTime = this.invincibilityStartTime + gameOptions.powerupDuration
        
        this.invincibilityTimer = this.time.delayedCall(gameOptions.powerupDuration, () => {
            this.invincible = false
            this.invincibilityText.setVisible(false)
            this.invincibilityBarBg.setVisible(false)
            this.invincibilityBarFill.setVisible(false)
        })
    }

    projectileHitEnemy(projectile, enemy) {
        projectile.destroy()
        enemy.destroy()
        
        this.score += 5
        this.scoreText.setText(this.score)
    }

    projectileHitPipe(projectile, pipe) {
        projectile.destroy()
    }

    hitEnemy() {
        if(this.gameOver) return
        
        if(this.invincible) return
        
        this.gameOver = true
        this.pipeTimer.destroy()
        this.enemyTimer.destroy()
        this.gameOverText.setVisible(true)
        
        this.pipesGroup.children.entries.forEach(pipe => {
            pipe.body.setVelocityX(0)
        })
        
        this.powerupsGroup.children.entries.forEach(powerup => {
            powerup.body.setVelocityX(0)
        })
        
        this.enemiesGroup.children.entries.forEach(enemy => {
            enemy.body.setVelocityX(0)
        })
    }

    hitPipe() {
        if(this.gameOver) return
        
        if(this.invincible) return
        
        this.gameOver = true
        this.pipeTimer.destroy()
        this.enemyTimer.destroy()
        this.gameOverText.setVisible(true)
        
        this.pipesGroup.children.entries.forEach(pipe => {
            pipe.body.setVelocityX(0)
        })
        
        this.powerupsGroup.children.entries.forEach(powerup => {
            powerup.body.setVelocityX(0)
        })
        
        this.enemiesGroup.children.entries.forEach(enemy => {
            enemy.body.setVelocityX(0)
        })
    }
    
    update() {
        if(this.gameOver) {
            if(this.restartKey.isDown || this.spaceKey.isDown) {
                this.gameOver = false;  // Reset game state
                this.scene.start("PlayGame")  // Start fresh scene
            }
            return
        }

        if(this.cursors.up.isDown || this.spaceKey.isDown) {
            this.flap()
        }

        if(this.invincible && this.invincibilityEndTime) {
            const currentTime = this.time.now
            const elapsed = currentTime - this.invincibilityStartTime
            const remaining = Math.max(0, this.invincibilityEndTime - currentTime)
            const progress = Math.min(1, elapsed / gameOptions.powerupDuration)
            
            this.invincibilityBarFill.clear()
            
            let color
            if(progress < 0.5) {
                color = 0x00ff00  // Green
            } else if(progress < 0.75) {
                color = 0xffff00  // Yellow
            } else {
                color = 0xff0000  // Red
            }
            
            this.invincibilityBarFill.fillStyle(color)
            this.invincibilityBarFill.fillRect(250, 150, 300 * (1 - progress), 20)
        }

        if(this.bird.y > game.config.height || this.bird.y < 0) {
            this.hitPipe()
        }

        // Remove pipes that are off screen
        this.pipesGroup.children.entries.forEach(pipe => {
            if(pipe.x < -100) {
                pipe.destroy()
            }
        })
        
        // Remove powerups that are off screen
        this.powerupsGroup.children.entries.forEach(powerup => {
            if(powerup.x < -100) {
                powerup.destroy()
            }
        })
        
        // Remove projectiles that are off screen
        this.projectilesGroup.children.entries.forEach(projectile => {
            if(projectile.x > 900) {
                projectile.destroy()
            }
        })
        
        // Remove enemies that are off screen
        this.enemiesGroup.children.entries.forEach(enemy => {
            if(enemy.x < -100) {
                enemy.destroy()
            }
        })
        
        // Remove score zones that are off screen
        this.scoreZonesGroup.children.entries.forEach(zone => {
            if(zone.x < -100) {
                zone.destroy()
            }
        })
    }
}